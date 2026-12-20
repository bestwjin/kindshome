export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://kinds.kr";
export const SITE_NAME = "kinds";
export const SITE_ALTERNATE_NAME = "카인즈";
export const SITE_EMAIL = "thekinds@naver.com";
export const SITE_TAX_ID = "257-07-02786";
export const SITE_TITLE = "kinds | 우리 회사에 맞춘 ERP 개발·관리·유지보수";
export const SITE_DESCRIPTION =
  "고객사의 업무 방식에 맞춘 ERP 개발부터 도입 후의 관리·유지보수까지. 필요한 기능을 만들고, 매일의 운영을 함께하는 kinds의 맞춤형 ERP 서비스를 만나보세요.";
export const SITE_DEFINITION =
  "카인즈(kinds)는 중소기업 업무에 맞춘 ERP·전산시스템을 개발하고, 도입 후 월 정액으로 관리·유지보수하는 회사입니다.";
export const SITE_KEYWORDS = [
  "kinds",
  "카인즈",
  "맞춤형 ERP",
  "중소기업 ERP",
  "ERP 커스터마이징",
  "ERP 도입 비용",
  "재고 관리",
  "견적 수주 관리",
  "ERP 유지보수",
  "ERP 맞춤 개발",
  "ERP 운영 관리",
];
export const KAKAO_CHANNEL_URL = "https://pf.kakao.com/_gUzxnX";
export const KAKAO_CHAT_URL = "http://pf.kakao.com/_gUzxnX/chat";
export const PORTAL_URL =
  process.env.NEXT_PUBLIC_PORTAL_URL ?? "https://work.kinds.kr";
export const SITE_FAQS = [
  {
    question: "우리 회사 업무에 맞게 어디까지 개발할 수 있나요?",
    answer:
      "기본 ERP 기능을 바탕으로 입력 항목, 화면, 메뉴와 권한, 출력 양식을 회사에 맞게 구성합니다. 별도 업무 흐름이나 추가 기능이 필요하면 현재 사용하는 문서와 업무 과정을 함께 살펴보고 개발 가능 범위, 일정과 비용을 먼저 정합니다.",
  },
  {
    question: "개발이 끝난 뒤에도 계속 관리해주시나요?",
    answer:
      "네. 도입 후에는 관리·운영과 유지보수를 이어갑니다. 운영 상태 확인, 오류 대응과 사용 문의 지원을 기본 구성으로 제안하며, 지원 시간과 대응 방식, 서버·백업 등 구체적인 운영 범위는 계약에서 확정합니다.",
  },
  {
    question: "엑셀로 업무를 관리하는 작은 회사도 도입할 수 있나요?",
    answer:
      "네. 거래처, 상품, 견적·수주, 재고 등 지금 필요한 업무부터 시작할 수 있습니다. 사용 중인 엑셀 양식과 업무 흐름을 알려주시면 기본 템플릿에서 활용할 기능과 맞춤 작업 범위를 함께 정리합니다.",
  },
  {
    question: "초기 80만원과 200만원 구성은 어떻게 다른가요?",
    answer:
      "약 80만원의 기본 맞춤형은 기존 템플릿의 메뉴·항목·권한 설정 중심, 약 200만원의 업무 확장형은 여기에 업무 흐름이나 입력 화면·출력 양식 조정을 더하는 구성입니다. 제시 금액은 VAT 별도의 예상 비용이며 실제 작업 범위, 데이터 이관 및 외부 연동을 포함한 최종 금액은 상담 후 견적으로 안내합니다.",
  },
  {
    question: "새로운 기능 개발도 월 비용에 포함되나요?",
    answer:
      "기존 기능의 유지보수와 새로운 기능 개발은 구분합니다. 신규 모듈, 큰 업무 흐름 변경, 외부 서비스 연동 등은 작업 범위를 확인하고 별도로 견적을 안내합니다.",
  },
  {
    question: "홈페이지 체험은 실제 ERP와 같은가요?",
    answer:
      "kinds ERP의 기본 업무를 둘러보는 간단한 샘플 체험입니다. 샘플 데이터 검색, 견적 등록, 상태 변경을 둘러볼 수 있으며 실제 ERP 서버와 연결되지 않습니다. 입력은 이 화면에서만 유지되고 새로고침하면 초기화됩니다. 실제 도입 화면과 상세 기능은 상담에서 확인할 수 있습니다.",
  },
  {
    question: "도입 기간과 데이터 이관은 어떻게 정하나요?",
    answer:
      "필요한 메뉴와 맞춤 기능, 기존 데이터 상태를 확인한 뒤 일정과 이관 범위를 협의합니다. 체험과 상담, 범위·견적 확정, 맞춤 구축·검수, 운영 시작 순서로 진행합니다.",
  },
] as const;
