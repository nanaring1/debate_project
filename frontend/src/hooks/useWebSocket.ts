import { useEffect, useRef, useState } from "react";

import type {
  RoomState,
  DebatePosition,
  User,
  ConnectionStatus,
} from "../types/debate";

const WS_URL =
  import.meta.env.VITE_WS_URL || "ws://localhost:8000";

const EMPTY_STATE: RoomState = {
  type: "state",
  messages: [],
  stats: {
    agree: 0,
    disagree: 0,
    neutral: 0,
  },
  online: 0,
  myPosition: null,
  initialPosition: null,
  finalPosition: null,
  isFinalized: false,
  autoFinalized: false,
  canChat: false,
  debate: null,
};

export default function useWebSocket(
  roomId: number,
  user: User
) {

  const socketRef = useRef<WebSocket | null>(null);

  const [status, setStatus] =
    useState<ConnectionStatus>("connecting");

  const [roomState, setRoomState] =
    useState<RoomState>(EMPTY_STATE);

  const [clockOffset, setClockOffset] = useState(0);

  const [ready, setReady] = useState(false);


  useEffect(() => {

    let stopped = false;

    let retryTimer: ReturnType<typeof setTimeout>;

    let socket: WebSocket;

    let retryCount = 0;

    setRoomState(EMPTY_STATE);

    setReady(false);


    function connect() {

      if (stopped) return;

      setStatus("connecting");

      setReady(false);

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


      // 서버 상태 수신
      socket.onmessage = (event) => {

        if (stopped) return;

        try {

          const data = JSON.parse(event.data);

          if (data.type === "state") {

            setRoomState(data);

            if (data.debate?.serverTime) {

              const serverTime = Date.parse(
                data.debate.serverTime
              );

              if (Number.isFinite(serverTime)) {

                setClockOffset(
                  serverTime - Date.now()
                );

              }

            }

            retryCount = 0;

            setReady(true);

          }

        } catch (error) {

          console.error("데이터 처리 오류:", error);

        }

      };


      // 연결 종료
      socket.onclose = (event) => {

        if (stopped) return;

        setStatus("disconnected");

        setReady(false);

        // 무한 재연결 방지
        if (
          event.code !== 1008 &&
          event.code !== 1000 &&
          retryCount < 5
        ) {

          retryCount += 1;

          retryTimer = setTimeout(connect, 3000);

        }

      };


      socket.onerror = () => {

        if (stopped) return;

        console.error("WebSocket 연결 오류");

      };

    }


    connect();


    return () => {

      stopped = true;

      clearTimeout(retryTimer);

      if (socket) {
        socket.close();
      }

      socketRef.current = null;

    };

  }, [roomId, user.id, user.nickname]);


  // 공통 WebSocket 데이터 전송
  function sendEvent(data: object): boolean {

    const socket = socketRef.current;

    if (
      !ready ||
      !socket ||
      socket.readyState !== WebSocket.OPEN
    ) {
      return false;
    }

    try {

      socket.send(JSON.stringify(data));

      return true;

    } catch {

      return false;

    }

  }


  // 현재 토론 가능 시간 확인
  function isActive(): boolean {

    if (roomState.debate?.status !== "active") {
      return false;
    }

    const now = Date.now() + clockOffset;

    return (
      now >= Date.parse(roomState.debate.startAt) &&
      now < Date.parse(roomState.debate.endAt)
    );

  }


  // 채팅 메시지 전송
  function sendMessage(content: string): boolean {

    const text = content.trim();

    if (
      !roomState.canChat ||
      !isActive() ||
      !text ||
      text.length > 500
    ) {
      return false;
    }

    return sendEvent({
      type: "message",
      content: text,
    });

  }


  // 최초 입장 선택
  function selectInitialPosition(
    position: DebatePosition
  ): boolean {

    if (
      !isActive() ||
      roomState.initialPosition !== null ||
      roomState.isFinalized
    ) {
      return false;
    }

    return sendEvent({
      type: "initial_position",
      position,
    });

  }


  // 최종 입장 선택
  function selectFinalPosition(
    position: DebatePosition
  ): boolean {

    if (
      !isActive() ||
      !roomState.initialPosition ||
      roomState.isFinalized
    ) {
      return false;
    }

    return sendEvent({
      type: "final_position",
      position,
    });

  }


  return {
    status,
    ready,
    messages: roomState.messages,
    stats: roomState.stats,
    online: roomState.online,

    myPosition: roomState.myPosition,
    initialPosition: roomState.initialPosition,
    finalPosition: roomState.finalPosition,

    isFinalized: roomState.isFinalized,
    autoFinalized: roomState.autoFinalized,

    canChat: ready && roomState.canChat,

    debate: roomState.debate,
    clockOffset,

    sendMessage,
    selectInitialPosition,
    selectFinalPosition,
  };

}