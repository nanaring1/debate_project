import { useState, useEffect, useRef } from "react";

import {
  MessageCircle,
  Send,
  Users,
  Clock,
  Lock,
  CheckCircle,
  ArrowRight,
} from "lucide-react";

import type {
  Topic,
  Position,
  DebatePosition,
  DebateInfo,
  ChatMessage,
  ConnectionStatus,
} from "../types/debate";


interface DebateRoomProps {
  topic: Topic;
  userId: string;

  initialPosition: DebatePosition | null;
  finalPosition: DebatePosition | null;

  isFinalized: boolean;
  autoFinalized: boolean;
  canChat: boolean;
  ready: boolean;

  debate: DebateInfo | null;
  clockOffset: number;

  messages: ChatMessage[];
  online: number;
  status: ConnectionStatus;

  onInitialPosition: (
    position: DebatePosition
  ) => boolean;

  onFinalPosition: (
    position: DebatePosition
  ) => boolean;

  onSendMessage: (content: string) => boolean;
}


const labels: Record<Position, string> = {
  agree: "찬성",
  disagree: "반대",
  neutral: "중립",
};

const positions: DebatePosition[] = [
  "agree",
  "disagree",
];


// 남은 시간 형식 변환
function formatCountdown(milliseconds: number) {

  const seconds = Math.max(
    0,
    Math.ceil(milliseconds / 1000)
  );

  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor(
    (seconds % 3600) / 60
  );

  const secs = seconds % 60;

  return [hours, minutes, secs]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");

}


// 한국 시간 표시
function formatTime(value: string) {

  return new Date(value).toLocaleTimeString(
    "ko-KR",
    {
      timeZone: "Asia/Seoul",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }
  );

}


export default function DebateRoom({
  topic,
  userId,

  initialPosition,
  finalPosition,

  isFinalized,
  autoFinalized,
  canChat,
  ready,

  debate,
  clockOffset,

  messages,
  online,
  status,

  onInitialPosition,
  onFinalPosition,
  onSendMessage,
}: DebateRoomProps) {

  const [input, setInput] = useState("");

  const [finalChoice, setFinalChoice] =
    useState<DebatePosition | null>(null);

  const [pending, setPending] =
    useState<"initial" | "final" | null>(null);

  const [actionError, setActionError] =
    useState("");

  const [now, setNow] = useState(
    Date.now() + clockOffset
  );

  const chatRef = useRef<HTMLDivElement>(null);

  const connected =
    status === "connected" && ready;


  // 서버 시간 기준 타이머
  useEffect(() => {

    function updateClock() {
      setNow(Date.now() + clockOffset);
    }

    updateClock();

    const timer = setInterval(updateClock, 1000);

    return () => clearInterval(timer);

  }, [clockOffset]);


  // 채팅 자동 스크롤
  useEffect(() => {

    const element = chatRef.current;

    if (element) {
      element.scrollTop = element.scrollHeight;
    }

  }, [messages]);


  // 서버의 저장 완료 응답 확인
  useEffect(() => {

    if (
      (pending === "initial" && initialPosition) ||
      (pending === "final" && isFinalized)
    ) {

      setPending(null);

      setActionError("");

    }

  }, [pending, initialPosition, isFinalized]);


  // 서버 응답 지연 처리
  useEffect(() => {

    if (!pending) return;

    const timer = setTimeout(() => {

      setPending(null);

      setActionError(
        "서버 응답을 확인하지 못했습니다. 다시 확인해 주세요."
      );

    }, 8000);

    return () => clearTimeout(timer);

  }, [pending]);


  // 토론 상태 계산
  const startAt = debate
    ? Date.parse(debate.startAt)
    : 0;

  const endAt = debate
    ? Date.parse(debate.endAt)
    : 0;

  const waiting =
    debate?.status === "waiting" && now < startAt;

  const closed =
    !!debate &&
    (
      debate.status === "closed" ||
      now >= endAt
    );

  const active =
    connected &&
    debate?.status === "active" &&
    now >= startAt &&
    now < endAt;

  const chatEnabled =
    active &&
    canChat &&
    !!initialPosition &&
    !isFinalized &&
    pending !== "final";

  const remaining = waiting
    ? startAt - now
    : endAt - now;


  // 최초 입장 선택
  function chooseInitial(
    position: DebatePosition
  ) {

    if (
      !active ||
      initialPosition ||
      pending
    ) return;

    const confirmed = window.confirm(
      `최초 입장을 '${labels[position]}'으로 선택하시겠습니까?\n` +
      "최초 입장은 변경할 수 없습니다."
    );

    if (!confirmed) return;

    setActionError("");

    if (onInitialPosition(position)) {

      setPending("initial");

    } else {

      setActionError(
        "최초 입장을 전송하지 못했습니다."
      );

    }

  }


  // 최종 입장 확정
  function confirmFinal() {

    if (
      !finalChoice ||
      !active ||
      !initialPosition ||
      isFinalized ||
      pending
    ) return;

    const confirmed = window.confirm(
      `최초 입장: ${labels[initialPosition]}\n` +
      `최종 입장: ${labels[finalChoice]}\n\n` +
      "최종 입장을 확정하시겠습니까?\n" +
      "확정 후에는 채팅 및 입장 변경이 불가능합니다."
    );

    if (!confirmed) return;

    setActionError("");

    if (onFinalPosition(finalChoice)) {

      setPending("final");

    } else {

      setActionError(
        "최종 입장을 전송하지 못했습니다."
      );

    }

  }


  // 채팅 전송
  function sendMessage() {

    const content = input.trim();

    if (!content || !chatEnabled) return;

    if (onSendMessage(content)) {

      setInput("");

    } else {

      setActionError(
        "메시지를 전송하지 못했습니다."
      );

    }

  }


  // 채팅 입력창 안내 문구
  function getPlaceholder() {

    if (!connected) {
      return "서버 연결을 확인하고 있습니다.";
    }

    if (closed) {
      return "토론이 종료되었습니다.";
    }

    if (waiting) {
      return "아직 토론 시작 전입니다.";
    }

    if (isFinalized) {
      return "최종 입장이 확정되었습니다.";
    }

    if (pending === "final") {
      return "최종 입장을 저장하고 있습니다.";
    }

    if (!initialPosition) {
      return "먼저 최초 입장을 선택해 주세요.";
    }

    if (!chatEnabled) {
      return "현재 채팅할 수 없습니다.";
    }

    return "논제에 대한 생각을 남겨보세요.";

  }


  return (

    <section className="panel debate-room">

      {/* 토론방 헤더 */}
      <div className="panel-heading">

        <MessageCircle size={21} />

        <h2>토론방</h2>

        <span className="online-count">
          <Users size={15} />
          {online}명
        </span>

        <span className={`room-status ${status}`}>

          {connected
            ? "● 연결됨"
            : status === "disconnected"
              ? "연결 끊김"
              : "연결 중..."}

        </span>

      </div>


      <h3 className="room-title">
        {topic.title}
      </h3>


      {/* 토론 시간 표시 */}
      <div className="debate-time-box">

        <div className="debate-time-heading">

          <span
            className={`debate-phase ${
              closed
                ? "closed"
                : active
                  ? "active"
                  : "waiting"
            }`}
          >

            {!debate
              ? "시간 확인 중"
              : closed
                ? "토론 종료"
                : active
                  ? "토론 진행 중"
                  : waiting
                    ? "토론 대기 중"
                    : "상태 확인 중"}

          </span>

          {debate && !closed && (

            <span className="debate-countdown">

              <Clock size={17} />

              {formatCountdown(remaining)}

            </span>

          )}

        </div>


        {debate && (

          <p className="debate-time-description">

            토론 시간: {formatTime(debate.startAt)}
            {" ~ "}
            {formatTime(debate.endAt)}

          </p>

        )}

      </div>


      {/* 최초 입장 선택 */}
      {!initialPosition && (

        <div className="position-area">

          <span>최초 입장을 선택해 주세요.</span>

          <p className="position-help">
            최초 입장은 선택 후 변경할 수 없습니다.
          </p>

          <div className="position-buttons">

            {positions.map((item) => (

              <button
                type="button"
                key={item}
                disabled={!active || !!pending}
                className={`position-button ${item}`}
                onClick={() => chooseInitial(item)}
              >

                {labels[item]}

              </button>

            ))}

          </div>

          {pending === "initial" && (
            <p className="position-help">
              최초 입장을 저장하는 중입니다.
            </p>
          )}

        </div>

      )}


      {/* 나의 입장 표시 */}
      {initialPosition && (

        <div className="my-position-box">

          <div className="my-position-row">

            <span>최초 입장</span>

            <strong
              className={`position-tag ${initialPosition}`}
            >
              {labels[initialPosition]}
            </strong>

          </div>

          <div className="my-position-row">

            <span>최종 입장</span>

            {finalPosition ? (

              <strong
                className={`position-tag ${finalPosition}`}
              >
                {labels[finalPosition]}
              </strong>

            ) : (

              <span className="muted">
                미확정
              </span>

            )}

          </div>

        </div>

      )}


      {/* 오류 메시지 */}
      {actionError && (

        <p className="debate-action-error" role="alert">
          {actionError}
        </p>

      )}


      {/* 채팅 기록 */}
      <div className="chat-messages" ref={chatRef}>

        <div className="chat-notice">
          서로의 의견을 존중하며 토론해 주세요.
        </div>


        {messages.length === 0 && (

          <div className="empty-chat">

            <MessageCircle size={36} />

            <p>
              {closed
                ? "등록된 채팅 기록이 없습니다."
                : waiting
                  ? "토론 시작을 기다려 주세요."
                  : "첫 번째 의견을 남겨보세요!"}
            </p>

          </div>

        )}


        {messages.map((message) => (

          <div
            key={message.id}
            className={`chat-message ${
              message.userId === userId
                ? "mine"
                : ""
            }`}
          >

            <div className="message-meta">

              <strong>

                {message.userId === userId
                  ? "나"
                  : message.nickname}

              </strong>

              <span
                className={`position-tag ${message.position}`}
              >
                {labels[message.position]}
              </span>

              <small>

                {formatTime(message.createdAt)}

              </small>

            </div>

            <div className="message-bubble">
              {message.content}
            </div>

          </div>

        ))}

      </div>


      {/* 채팅 입력창 */}
      <form
        className="chat-input"
        onSubmit={(event) => {

          event.preventDefault();

          sendMessage();

        }}
      >

        <input
          value={input}
          maxLength={500}
          disabled={!chatEnabled}
          placeholder={getPlaceholder()}
          onChange={(event) =>
            setInput(event.target.value)
          }
        />

        <button
          type="submit"
          disabled={
            !input.trim() ||
            !chatEnabled
          }
        >

          <Send size={17} />

          보내기

        </button>

      </form>


      {/* 최종 입장 선택 */}
      {active &&
        initialPosition &&
        !isFinalized && (

        <div className="final-position-box">

          <h3>최종 입장 확정</h3>

          <p>
            토론을 마쳤다면 최종 입장을 선택해 주세요.
          </p>

          <div className="position-buttons">

            {positions.map((item) => (

              <button
                type="button"
                key={item}
                disabled={!!pending}
                className={`position-button ${item} ${
                  finalChoice === item
                    ? "selected"
                    : ""
                }`}
                onClick={() => setFinalChoice(item)}
              >

                {labels[item]}

              </button>

            ))}

          </div>


          <button
            type="button"
            className="final-confirm-button"
            disabled={
              !finalChoice ||
              !!pending ||
              !active
            }
            onClick={confirmFinal}
          >

            <Lock size={16} />

            {pending === "final"
              ? "저장 중..."
              : "최종 입장 확정하기"}

          </button>


          <small className="final-warning">
            확정 이후에는 채팅 및 입장 변경이 불가능합니다.
          </small>

        </div>

      )}


      {/* 최종 입장 확정 결과 */}
      {isFinalized && (

        <div className="final-result-box">

          <div className="final-result-heading">

            <CheckCircle size={21} />

            <strong>
              {autoFinalized
                ? "최종 입장이 자동 확정되었습니다."
                : "최종 입장이 확정되었습니다."}
            </strong>

          </div>


          {initialPosition && finalPosition && (

            <div className="position-transition">

              <span
                className={`position-tag ${initialPosition}`}
              >
                {labels[initialPosition]}
              </span>

              <ArrowRight size={20} />

              <span
                className={`position-tag ${finalPosition}`}
              >
                {labels[finalPosition]}
              </span>

            </div>

          )}


          <p>

            {autoFinalized
              ? "종료 전 최종 입장을 선택하지 않아 최초 입장이 유지되었습니다."
              : "다른 참여자들의 토론 내용을 계속 열람할 수 있습니다."}

          </p>

        </div>

      )}


      {/* 토론 종료 안내 */}
      {closed && (

        <div className="debate-closed-notice">

          <Lock size={18} />

          <span>
            오늘의 토론이 종료되었습니다.
            토론 결과는 다음 날 발표됩니다.
          </span>

        </div>

      )}

    </section>

  );

}