
import { useEffect, useRef, useState } from "react";

import type {
  RoomState,
  Position,
  User,
  ConnectionStatus,
} from "../types/debate";

const WS_URL =
  import.meta.env.VITE_WS_URL || "ws://localhost:8000";

export default function useWebSocket(
  roomId: number,
  user: User
) {
  const socketRef = useRef<WebSocket | null>(null);

  const [status, setStatus] =
    useState<ConnectionStatus>("connecting");

  const [roomState, setRoomState] = useState<RoomState>({
    type: "state",
    messages: [],
    stats: {
      agree: 0,
      disagree: 0,
      neutral: 0,
    },
    online: 0,
    myPosition: null,
  });

  useEffect(() => {
    let stopped = false;
    let retryTimer: ReturnType<typeof setTimeout>;
    let socket: WebSocket;

    function connect() {
      if (stopped) return;

      setStatus("connecting");

      const params = new URLSearchParams({
        user_id: user.id,
        nickname: user.nickname,
      });

      socket = new WebSocket(
        `${WS_URL}/ws/${roomId}?${params.toString()}`
      );

      socketRef.current = socket;

      // 연결 성공
      socket.onopen = () => {
        if (stopped) return;

        setStatus("connected");
        console.log("WebSocket 연결 성공:", roomId);
      };

      // 서버 데이터 수신
      socket.onmessage = (event) => {
        if (stopped) return;

        try {
          const data = JSON.parse(event.data);

          if (data.type === "state") {
            setRoomState(data);
          }
        } catch (error) {
          console.error("데이터 처리 오류:", error);
        }
      };

      // 연결 종료
      socket.onclose = (event) => {
        if (stopped) return;

        setStatus("disconnected");

        if (event.code !== 1008) {
          retryTimer = setTimeout(connect, 3000);
        }
      };

      socket.onerror = () => {
        if (stopped) return;

        console.error("WebSocket 연결 오류");
      };
    }

    connect();

    // 토론방 이동 또는 컴포넌트 종료
    return () => {
      stopped = true;
      clearTimeout(retryTimer);

      if (socket) {
        socket.close();
      }

      socketRef.current = null;
    };
  }, [roomId, user.id, user.nickname]);

  function sendMessage(content: string) {
    const socket = socketRef.current;

    if (
      !socket ||
      socket.readyState !== WebSocket.OPEN
    ) {
      return false;
    }

    socket.send(
      JSON.stringify({
        type: "message",
        content,
      })
    );

    return true;
  }

  function changePosition(position: Position) {
    const socket = socketRef.current;

    if (
      !socket ||
      socket.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    socket.send(
      JSON.stringify({
        type: "position",
        position,
      })
    );
  }

  return {
    status,
    messages: roomState.messages,
    stats: roomState.stats,
    online: roomState.online,
    myPosition: roomState.myPosition,
    sendMessage,
    changePosition,
  };
}
