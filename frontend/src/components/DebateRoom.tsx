
import { useState, useEffect, useRef } from "react";

import {
  MessageCircle,
  Send,
  Users,
} from "lucide-react";

import type {
  Topic,
  Position,
  ChatMessage,
  ConnectionStatus,
} from "../types/debate";

interface DebateRoomProps {
  topic: Topic;
  userId: string;
  position: Position | null;
  messages: ChatMessage[];
  online: number;
  status: ConnectionStatus;
  onPositionChange: (position: Position) => void;
  onSendMessage: (content: string) => boolean;
}

const labels: Record<Position, string> = {
  agree: "찬성",
  disagree: "반대",
  neutral: "중립",
};

export default function DebateRoom({
  topic,
  userId,
  position,
  messages,
  online,
  status,
  onPositionChange,
  onSendMessage,
}: DebateRoomProps) {
  const [input, setInput] = useState("");

  const chatRef = useRef<HTMLDivElement>(null);

  const connected = status === "connected";

  useEffect(() => {
    const element = chatRef.current;

    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages]);

  function sendMessage() {
    const content = input.trim();

    if (!content || !connected || !position) return;

    if (onSendMessage(content)) {
      setInput("");
    }
  }

  return (
    <section className="panel debate-room">

      <div className="panel-heading">
        <MessageCircle size={21} />

        <h2>토론방</h2>

        <span className="online-count">
          <Users size={15} />
          {online}명
        </span>

        <span className={`room-status ${status}`}>
          {status === "connected"
            ? "● 연결됨"
            : status === "connecting"
              ? "연결 중..."
              : "연결 끊김"}
        </span>
      </div>

      <h3 className="room-title">
        {topic.title}
      </h3>

      <div className="position-area">
        <span>나의 입장을 선택하세요.</span>

        <div className="position-buttons">
          {(
            ["agree", "disagree", "neutral"] as Position[]
          ).map((item) => (
            <button
              key={item}
              disabled={!connected}
              className={`position-button ${item} ${
                position === item ? "selected" : ""
              }`}
              onClick={() => onPositionChange(item)}
            >
              {labels[item]}
            </button>
          ))}
        </div>
      </div>

      <div className="chat-messages" ref={chatRef}>

        <div className="chat-notice">
          서로의 의견을 존중하며 토론해 주세요.
        </div>

        {messages.length === 0 && (
          <div className="empty-chat">
            <MessageCircle size={36} />
            <p>첫 번째 의견을 남겨보세요!</p>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`chat-message ${
              message.userId === userId ? "mine" : ""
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
                {new Date(
                  message.createdAt
                ).toLocaleTimeString("ko-KR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </small>
            </div>

            <div className="message-bubble">
              {message.content}
            </div>
          </div>
        ))}
      </div>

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
          disabled={!connected || !position}
          placeholder={
            !connected
              ? "서버에 연결하는 중입니다."
              : !position
                ? "먼저 입장을 선택해 주세요."
                : "논제에 대한 생각을 남겨보세요."
          }
          onChange={(event) =>
            setInput(event.target.value)
          }
        />

        <button
          type="submit"
          disabled={
            !input.trim() ||
            !connected ||
            !position
          }
        >
          <Send size={17} />
          보내기
        </button>
      </form>
    </section>
  );
}
