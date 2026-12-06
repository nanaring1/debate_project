import {
  registerUser,
  getRegisteredUser,
} from "../api/debate";


export interface AnonymousUser {
  userId: string;
  nickname: string;
  dbId?: number;
}


const USER_KEY = "debate_user";

const PENDING_KEY = "debate_pending_uuid";


// 사용자 정보 저장
function saveUser(user: AnonymousUser): AnonymousUser {

  localStorage.setItem(
    USER_KEY,
    JSON.stringify(user)
  );

  return user;
}


// 기존 사용자 정보 가져오기
export function getUser(): AnonymousUser | null {

  const saved = localStorage.getItem(USER_KEY);

  if (!saved) return null;

  try {

    const user = JSON.parse(saved);

    if (
      typeof user.userId !== "string" ||
      typeof user.nickname !== "string" ||
      user.nickname.trim().length < 2 ||
      user.nickname.trim().length > 12
    ) {
      return null;
    }

    return user;

  } catch {

    return null;

  }
}


// 기존 사용자 Oracle 연동 및 복원
export async function restoreUser(): Promise<AnonymousUser | null> {

  const savedUser = getUser();

  if (!savedUser) {
    return null;
  }

  // Oracle에 등록된 사용자 조회
  let registered = await getRegisteredUser(
    savedUser.userId
  );

  // 기존 브라우저에만 존재하던 사용자 등록
  if (!registered) {

    registered = await registerUser(
      savedUser.userId,
      savedUser.nickname
    );

  }

  // Oracle 정보를 기준으로 저장
  return saveUser({
    userId: registered.userId,
    nickname: registered.nickname,
    dbId: registered.id,
  });
}


// 최초 사용자 등록
export async function createUser(
  nickname: string
): Promise<AnonymousUser> {

  const existingUser = getUser();

  if (existingUser) {

    const restored = await restoreUser();

    if (restored) {
      return restored;
    }

  }

  const name = nickname.trim();

  if (name.length < 2 || name.length > 12) {

    throw new Error(
      "닉네임은 2~12글자로 입력해주세요."
    );

  }

  // 등록 재시도 시에도 같은 UUID 사용
  let userId = localStorage.getItem(PENDING_KEY);

  if (!userId) {

    userId = crypto.randomUUID();

    localStorage.setItem(PENDING_KEY, userId);

  }

  // 이전 등록 요청이 이미 성공했는지 확인
  let registered = await getRegisteredUser(userId);

  if (!registered) {

    registered = await registerUser(
      userId,
      name
    );

  }

  // Oracle 등록 성공 후에만 사용자 정보 저장
  const user = saveUser({

    userId: registered.userId,

    nickname: registered.nickname,

    dbId: registered.id,

  });

  localStorage.removeItem(PENDING_KEY);

  return user;
}


// 랜덤 닉네임 생성
export function generateNickname(): string {

  const adjectives = [
    "논리적인",
    "생각하는",
    "현명한",
    "궁금한",
    "침착한",
    "철학하는",
    "용감한",
    "신중한",
  ];

  const animals = [
    "고양이",
    "여우",
    "토끼",
    "부엉이",
    "판다",
    "다람쥐",
    "펭귄",
    "수달",
  ];

  const adjective =
    adjectives[Math.floor(Math.random() * adjectives.length)];

  const animal =
    animals[Math.floor(Math.random() * animals.length)];

  const number =
    Math.floor(Math.random() * 90) + 10;

  return `${adjective}${animal}${number}`;
}