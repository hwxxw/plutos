// 대신자산운용 브랜드 팔레트 — 사용자 제공 로고 이미지에서 추출 (JPEG 기준 근사값)
export const C = {
  charcoal: "#4B4B49", // 심벌
  ink: "#1E2124", // 본문 진한색
  navy: "#0074BB",
  blue: "#0090C9",
  cyan: "#009EC5",
  teal: "#01B2BC",
  tealGreen: "#02B2A2",
  green: "#22B48B",
  paper: "#F3F6F8",
  night: "#14181B",
  dot: "#39424A",
  white: "#FFFFFF",
};
export const STRIPES = [C.navy, C.blue, C.cyan, C.teal, C.tealGreen, C.green];

// 영상 수치 — 시안 기준 (출처: 시안 표기 '한국거래소·한국ESG기준원', 2026.06.10 집계). 확인된 값으로 바꿀 때 여기만 수정.
export const DATA = {
  quarter: "2026년 1분기",
  total: 170,
  against: 18,
  caseDate: "2017.03.24",
  caseCompany: "SK하이닉스",
  caseAgenda: "사외이사 선임 안건",
  caseVote: "찬성",
  sourceCase: "자료: 한국거래소 · 한국ESG기준원",
  sourceStats: "1점 = 안건 1건 · 2026.06.10 집계",
  sourceCriteria: "자료: 대신자산운용 스튜어드십코드 원칙 5",
  law: "근거: 자본시장법 제87조 제1항",
};

export const FPS = 30;
export const MUSIC_START = 54; // 음악 시작 프레임 (120BPM → 1박 15프레임, 1마디 60프레임)
export const beat = (n: number) => MUSIC_START + n * 15;
