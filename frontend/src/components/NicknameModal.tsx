import { useState, useRef } from "react";
import type { FormEvent } from "react";

import {
  UserRound,
  Shuffle,
  Info,
} from "lucide-react";

import {
  createUser,
  generateNickname,
} from "../utils/user";

import type { AnonymousUser } from "../utils/user";


interface NicknameModalProps {
  onComplete: (user: AnonymousUser) => void;
}


export default function NicknameModal({
  onComplete,
}: NicknameModalProps) {

  const [nickname, setNickname] = useState("");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const submitting = useRef(false);


  const valid =
    nickname.trim().length >= 2 &&
    nickname.trim().length <= 12;


  async function handleSubmit(
    e: FormEvent<HTMLFormElement>
  ) {

    e.preventDefault();

    if (!valid || submitting.current) return;

    submitting.current = true;

    setLoading(true);

    setError("");

    try {

      const user = await createUser(nickname);

      onComplete(user);

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : "사용자 등록에 실패했습니다."
      );

    } finally {

      submitting.current = false;

      setLoading(false);

    }

  }


  return (

    <div className="nickname-overlay">

      <form
        className="nickname-modal"
        onSubmit={handleSubmit}
      >

        <div className="nickname-icon">
          <UserRound size={30} />
        </div>

        <h2>토론에 오신 것을 환영합니다!</h2>

        <p className="nickname-description">
          토론에서 사용할 익명 닉네임을 설정해 주세요.
        </p>

        <label htmlFor="nickname">
          닉네임
        </label>

        <div className="nickname-input-row">

          <input
            id="nickname"
            type="text"
            value={nickname}
            maxLength={12}
            placeholder="닉네임을 입력하세요"
            disabled={loading}
            onChange={(e) => {
              setNickname(e.target.value);
              setError("");
            }}
            autoFocus
          />

          <button
            type="button"
            className="random-nickname-btn"
            disabled={loading}
            onClick={() => {
              setNickname(generateNickname());
              setError("");
            }}
          >

            <Shuffle size={16} />
            랜덤

          </button>

        </div>

        <div className="nickname-length">
          {nickname.length}/12
        </div>

        {error && (

          <div
            className="nickname-error"
            role="alert"
          >
            {error}
          </div>

        )}

        <div className="nickname-notice">

          <Info size={20} />

          <span>
            닉네임은 최초 설정 이후 변경할 수 없습니다.
            신중하게 선택해 주세요.
          </span>

        </div>

        <button
          type="submit"
          className="nickname-submit"
          disabled={!valid || loading}
        >

          {loading
            ? "사용자 등록 중..."
            : "토론 시작하기"}

        </button>

      </form>

    </div>

  );

}