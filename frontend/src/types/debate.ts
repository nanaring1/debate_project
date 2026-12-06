export interface Topic {
  id: number;
  title: string;
  article_title: string;
  description: string;
  category: string;
  source_url: string;
  source_name: string;
  score: number;
  created_date: string;
}

// 기존 컴포넌트 호환용
export type Position = "agree" | "disagree" | "neutral";

// 실제 선택 가능한 입장
export type DebatePosition = "agree" | "disagree";

// 토론 진행 상태
export type DebateStatus =
  | "waiting"
  | "active"
  | "closed";

// 토론 시간 정보
export interface DebateInfo {
  status: DebateStatus;
  startAt: string;
  endAt: string;
  serverTime: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  nickname: string;
  content: string;
  position: Position;
  createdAt: string;
}

export interface PositionStats {
  agree: number;
  disagree: number;
  neutral: number;
}

// WebSocket 서버 상태
export interface RoomState {
  type: "state";

  messages: ChatMessage[];

  stats: PositionStats;

  online: number;

  myPosition: Position | null;

  initialPosition: DebatePosition | null;

  finalPosition: DebatePosition | null;

  isFinalized: boolean;

  autoFinalized: boolean;

  canChat: boolean;

  debate: DebateInfo | null;
}

export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected";

export interface User {
  id: string;
  nickname: string;
}

// 개별 토론 결과
export interface DebateResult {
  topicId: number;
  title: string;

  total: number;

  initialAgree: number;
  initialDisagree: number;

  finalAgree: number;
  finalDisagree: number;

  agreeToAgree: number;
  agreeToDisagree: number;

  disagreeToAgree: number;
  disagreeToDisagree: number;

  changed: number;
  maintained: number;

  autoFinalized: number;

  changeRate: number;
}


// 토론 결과 API 응답
export interface DebateResultsResponse {
  date: string;
  results: DebateResult[];
}