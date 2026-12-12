/** 운영자 접속은 알림에서 제외한다. */
export const OWNER_VISIT_IP = "182.215.75.16";

const EXCLUDED_VISIT_IPS = new Set([
  OWNER_VISIT_IP,
  "182.172.14.75",
  "localhost",
  "127.0.0.1",
  "::1",
  "0:0:0:0:0:0:0:1",
]);

/** 같은 IP의 새로고침으로 알림이 반복되지 않게 하는 간격 */
export const VISIT_ALERT_DEDUPE_SECONDS = 30 * 60;

type VisitAlertStore = {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
};

export type VisitAlertEnv = {
  VISITS?: VisitAlertStore;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
};

export type TelegramResult =
  | { ok: true }
  | { ok: false; reason: string; status?: number };

/** Return only safe diagnostics; never expose the bot URL or token. */
export async function sendTelegramMessage(env: VisitAlertEnv, text: string): Promise<TelegramResult> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return { ok: false, reason: "missing-configuration" };

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(10_000),
    });
    const result = await response.json() as { ok?: boolean; error_code?: number; description?: string };
    if (response.ok && result.ok === true) return { ok: true };
    const status = result.error_code ?? response.status;
    const description = result.description?.toLowerCase() ?? "";
    const reason = status === 401 || status === 404 ? "invalid-bot-token"
      : description.includes("chat not found") ? "chat-not-found"
      : status === 403 ? "bot-blocked-or-chat-not-started"
      : status === 429 ? "rate-limited"
      : "telegram-rejected";
    return { ok: false, reason, status };
  } catch {
    return { ok: false, reason: "telegram-network-error" };
  }
}

export function shouldNotifyVisit(ip: string, country?: string) {
  // Only notify for IPs geolocated to South Korea; unknown locations are skipped.
  if (country?.trim().toUpperCase() !== "KR") return false;
  const normalized = ip.trim().toLowerCase().replace(/^::ffff:/, "");
  return Boolean(normalized) && !EXCLUDED_VISIT_IPS.has(normalized);
}

type AlertVisit = { ip: string; country?: string; region?: string; city?: string; bot?: boolean; searchBot?: string };

export function visitAlertMessage({ ip, country, region, city, searchBot }: AlertVisit, isNew = false) {
  const nation = country?.trim().toUpperCase() === "KR" ? "대한민국" : country?.trim();
  const parts = [nation, region?.trim(), city?.trim()].filter(Boolean);
  const location = [...new Set(parts)].join(" · ") || "확인 불가";
  const message = `${isNew ? "[신규] " : ""}kinds.kr 접속발생 ip:${ip.trim()}\nIP 추정 위치: ${location}`;
  return searchBot ? `${message}\n검색엔진 봇: ${searchBot}` : message;
}

function alertKey(ip: string) {
  return `alert:${ip.trim()}`;
}

async function markVisit(store: VisitAlertStore, ip: string) {
  const normalized = ip.trim().toLowerCase().replace(/^::ffff:/, "");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  const key = `seen:${hash}`;
  const ttl = 180 * 24 * 60 * 60;
  const previous = await store.get(key);
  await store.put(key, "1", { expirationTtl: ttl });
  if (previous) return false;
  // Snapshot of visits recorded before per-IP keys were introduced.
  const history = await store.get("visit-history-v1");
  return !history || !(JSON.parse(history)[hash] > Date.now() - ttl * 1000);
}

export async function notifyVisit(env: VisitAlertEnv, visit: AlertVisit) {
  const visits = env.VISITS;
  if (!visits || !shouldNotifyVisit(visit.ip, visit.country)) return false;
  const isNew = await markVisit(visits, visit.ip).catch(() => false);

  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return false;

  const key = alertKey(visit.ip);
  if (await visits.get(key)) return false;

  const result = await sendTelegramMessage(env, visitAlertMessage(visit, isNew));
  await visits.put("telegram:delivery-status", JSON.stringify({ ...result, at: new Date().toISOString() }), {
    expirationTtl: 24 * 60 * 60,
  });
  if (!result.ok) {
    console.warn("Telegram visit alert failed", result);
    return false;
  }

  await visits.put(key, "1", { expirationTtl: VISIT_ALERT_DEDUPE_SECONDS });
  return true;
}
