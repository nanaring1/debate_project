
import type { Topic } from "../types/debate";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000";

export async function getTodayTopics(): Promise<Topic[]> {
  const response = await fetch(`${API_URL}/api/topics/today`);

  if (!response.ok) {
    throw new Error("토론 주제를 불러오지 못했습니다.");
  }

  return response.json();
}
