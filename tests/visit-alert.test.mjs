import test from "node:test";
import assert from "node:assert/strict";
import { classifyVisitUserAgent } from "../src/lib/visits.ts";
import { OWNER_VISIT_IP, shouldNotifyVisit, visitAlertMessage, notifyVisit, sendTelegramMessage, VISIT_ALERT_DEDUPE_SECONDS } from "../src/lib/visit-alert.ts";

test("owner IP and empty visits are not alerted", () => {
  assert.equal(shouldNotifyVisit(OWNER_VISIT_IP, "KR"), false);
  assert.equal(shouldNotifyVisit(`  ${OWNER_VISIT_IP}  `, "KR"), false);
  assert.equal(shouldNotifyVisit("", "KR"), false);
});

test("Telegram rejects invalid tokens, unknown chats, and blocked conversations with safe diagnostics", async (t) => {
  for (const [status, description, reason] of [
    [401, "Unauthorized", "invalid-bot-token"],
    [404, "Not Found", "invalid-bot-token"],
    [400, "Bad Request: chat not found", "chat-not-found"],
    [403, "Forbidden: bot was blocked by the user", "bot-blocked-or-chat-not-started"],
    [429, "Too Many Requests", "rate-limited"],
  ]) {
    t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ ok: false, error_code: status, description }), { status }));
    const result = await sendTelegramMessage({ TELEGRAM_BOT_TOKEN: "secret-token", TELEGRAM_CHAT_ID: "test-chat" }, "test");
    assert.deepEqual(result, { ok: false, reason, status });
    assert.equal(JSON.stringify(result).includes("secret-token"), false);
    t.mock.restoreAll();
  }
});

test("missing configuration and network failures never leak credentials", async (t) => {
  assert.deepEqual(await sendTelegramMessage({}, "test"), { ok: false, reason: "missing-configuration" });
  t.mock.method(globalThis, "fetch", async () => { throw new Error("request URL contains secret-token"); });
  assert.deepEqual(await sendTelegramMessage({ TELEGRAM_BOT_TOKEN: "secret-token", TELEGRAM_CHAT_ID: "test-chat" }, "test"), { ok: false, reason: "telegram-network-error" });
});

test("failed delivery is not marked successful or suppressed for 30 minutes", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ ok: false, error_code: 400, description: "Bad Request: chat not found" }), { status: 400 }));
  t.mock.method(console, "warn", () => {});
  let writes = 0;
  const env = {
    TELEGRAM_BOT_TOKEN: "test-token", TELEGRAM_CHAT_ID: "test-chat",
    VISITS: { async get() { return null; }, async put(key) { if (key.startsWith("alert:")) writes++; } },
  };
  assert.equal(await notifyVisit(env, { country: "KR", ip: "203.0.113.10" }), false);
  assert.equal(writes, 0);
});

test("localhost and loopback addresses are not alerted", () => {
  for (const ip of ["localhost", " LOCALHOST ", "127.0.0.1", "::1", "0:0:0:0:0:0:0:1", "::ffff:127.0.0.1", `::ffff:${OWNER_VISIT_IP}`]) {
    assert.equal(shouldNotifyVisit(ip, "KR"), false, ip);
  }
});

test("other visitor IPs are alerted with the site message", () => {
  assert.equal(shouldNotifyVisit("203.0.113.10", "KR"), true);
  assert.equal(visitAlertMessage({ ip: " 203.0.113.10 ", country: "KR" }), "kinds.kr 접속발생 ip:203.0.113.10\nIP 추정 위치: 대한민국");
});

test("visit alerts identify search crawler tokens in the User-Agent", () => {
  for (const [ua, name] of [
    ["Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)", "Yeti (네이버)"],
    ["Mozilla/5.0 (compatible; Daum/4.1; +https://cs.daum.net/)", "Daum (다음)"],
    ["Googlebot/2.1", "Googlebot (구글)"],
    ["Googlebot-Image/1.0", "Googlebot-Image (구글)"],
    ["Googlebot-Video/1.0", "Googlebot-Video (구글)"],
    ["Mozilla/5.0 (compatible; BingBot/2.0)", "bingbot (빙)"],
  ]) {
    assert.deepEqual(classifyVisitUserAgent(ua), { bot: true, searchBot: name });
  }
  for (const ua of ["", "Mozilla/5.0", "TelegramBot/1.0", "MyYeti/1.0", "Yeti-Browser/1.0", "https://example.org/Googlebot"]) {
    const { searchBot } = classifyVisitUserAgent(ua);
    assert.equal(visitAlertMessage({ ip: "203.0.113.10", searchBot }), "kinds.kr 접속발생 ip:203.0.113.10\nIP 추정 위치: 확인 불가");
  }
});

test("external visits send Telegram messages including bots, with repeat suppression", async (t) => {
  const stored = new Map();
  const messages = [];
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    messages.push(JSON.parse(options.body));
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  });
  const env = {
    TELEGRAM_BOT_TOKEN: "test-token",
    TELEGRAM_CHAT_ID: "test-chat",
    VISITS: {
      async get(key) { return stored.get(key) ?? null; },
      async put(key, value, options) {
        if (key.startsWith("alert:")) assert.equal(options.expirationTtl, VISIT_ALERT_DEDUPE_SECONDS);
        stored.set(key, value);
      },
    },
  };
  for (const ip of [OWNER_VISIT_IP, "182.172.14.75", "::ffff:182.172.14.75", "localhost", "127.0.0.1", "::1"]) {
    assert.equal(await notifyVisit(env, { ip, country: "KR" }), false);
  }
  assert.equal(messages.length, 0);
  assert.equal(await notifyVisit(env, { country: "KR", region: "Gyeonggi-do", city: "Suwon", ip: "203.0.113.10", ...classifyVisitUserAgent("Yeti/1.1") }), true);
  assert.deepEqual(messages, [{ chat_id: "test-chat", text: "[신규] kinds.kr 접속발생 ip:203.0.113.10\nIP 추정 위치: 대한민국 · Gyeonggi-do · Suwon\n검색엔진 봇: Yeti (네이버)" }]);
  assert.equal(await notifyVisit(env, { country: "KR", ip: "203.0.113.10" }), false);
  assert.equal(messages.length, 1);
  stored.delete("alert:203.0.113.10");
  assert.equal(await notifyVisit(env, { country: "KR", ip: "203.0.113.10" }), true);
  assert.match(messages[1].text, /^kinds.kr/);
  const seen = [...stored.keys()].find(key => key.startsWith("seen:"));
  stored.delete(seen);
  stored.delete("alert:203.0.113.10");
  stored.set("visit-history-v1", JSON.stringify({ [seen.slice(5)]: Date.now() }));
  assert.equal(await notifyVisit(env, { country: "KR", ip: "203.0.113.10" }), true);
  assert.match(messages[2].text, /^kinds.kr/);
});

 test("only South Korean IPs qualify", () => {
for (const country of ["US", "JP", "CN", "XX", "T1", "", undefined]) assert.equal(shouldNotifyVisit("203.0.113.10", country), false);
assert.equal(shouldNotifyVisit("203.0.113.10", " kr "), true);
assert.equal(shouldNotifyVisit("182.172.14.75", "KR"), false);
});
test("foreign visits never call Telegram or KV", async (t) => {
t.mock.method(globalThis,"fetch",()=>assert.fail("must not send"));
const env={TELEGRAM_BOT_TOKEN:"test",TELEGRAM_CHAT_ID:"test",VISITS:{async get(){assert.fail("must not read");},async put(){assert.fail("must not write");}}};
for(const country of ["US","JP","XX","",undefined]) assert.equal(await notifyVisit(env,{ip:"203.0.113.10",country}),false);
});
