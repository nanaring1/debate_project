
export interface Topic {
  id: number;
  category: string;
  title: string;
  article_title: string;
  summary: string;
  issues: string[];
}

export type Position = "agree" | "disagree" | "neutral";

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


export interface RoomState {
  type: "state";
  messages: ChatMessage[];
  stats: PositionStats;
  online: number;
  myPosition: Position | null;
}

export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected";

export interface User {
  id: string;
  nickname: string;
}
