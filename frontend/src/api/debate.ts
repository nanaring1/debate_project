
import type {
  Topic,
  DebateResultsResponse,
} from "../types/debate";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000";


// Oracle 사용자 정보 형식
export interface RegisteredUser {
  id: number;
  userId: string;
  nickname: string;
  createdAt: string;
}


// API 오류 처리
async function getErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {

  try {
    const data = await response.json();

    if (typeof data.detail === "string") {
      return data.detail;
    }

  } catch {
    // JSON 응답이 아닌 경우 기본 오류 사용
  }

  return fallback;
}


// 오늘의 토론 주제 조회
export async function getTodayTopics(): Promise<Topic[]> {

  const response = await fetch(
    `${API_URL}/api/topics/today`
  );

  if (!response.ok) {
    throw new Error("토론 주제를 불러오지 못했습니다.");
  }

  return response.json();
}


// Oracle 사용자 등록
export async function registerUser(
  userId: string,
  nickname: string
): Promise<RegisteredUser> {

  const response = await fetch(
    `${API_URL}/api/users/register`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        userId,
        nickname,
      }),
    }
  );

  if (!response.ok) {

    throw new Error(
      await getErrorMessage(
        response,
        "사용자 등록에 실패했습니다."
      )
    );

  }

  return response.json();
}


// 기존 사용자 조회
export async function getRegisteredUser(
  userId: string
): Promise<RegisteredUser | null> {

  const response = await fetch(
    `${API_URL}/api/users/${encodeURIComponent(userId)}`
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {

    throw new Error(
      await getErrorMessage(
        response,
        "사용자 정보를 불러오지 못했습니다."
      )
    );

  }

  return response.json();
}

// 어제의 토론 결과 조회
export async function getYesterdayResults():
  Promise<DebateResultsResponse> {

  const response = await fetch(
    `${API_URL}/api/results/yesterday`
  );

  if (!response.ok) {

    throw new Error(
      "토론 결과를 불러오지 못했습니다."
    );

  }

  return response.json();

}