import { useEffect, useState } from "react";

import Header from "./components/Header";
import Hero from "./components/Hero";
import TopicList from "./components/TopicList";
import ArticlePanel from "./components/ArticlePanel";
import PositionSummary from "./components/PositionSummary";
import DebateRoom from "./components/DebateRoom";
import NicknameModal from "./components/NicknameModal";

import useWebSocket from "./hooks/useWebSocket";

import { getTodayTopics } from "./api/debate";

import { restoreUser } from "./utils/user";

import DebateResults from "./components/DebateResults";

import type { Topic, User } from "./types/debate";
import type { AnonymousUser } from "./utils/user";

import "./App.css";


// 토론방별 화면 및 WebSocket 관리
function RoomContent({
  topic,
  user,
}: {
  topic: Topic;
  user: User;
}) {

  const {
    status,
    ready,
    messages,
    stats,
    online,

    initialPosition,
    finalPosition,

    isFinalized,
    autoFinalized,
    canChat,

    debate,
    clockOffset,

    sendMessage,
    selectInitialPosition,
    selectFinalPosition,

  } = useWebSocket(topic.id, user);


  return (

    <div className="debate-layout">

      <aside className="sidebar">

        <ArticlePanel topic={topic} />

        <PositionSummary stats={stats} />

      </aside>


      <DebateRoom
        topic={topic}
        userId={user.id}

        initialPosition={initialPosition}
        finalPosition={finalPosition}

        isFinalized={isFinalized}
        autoFinalized={autoFinalized}

        canChat={canChat}
        ready={ready}

        debate={debate}
        clockOffset={clockOffset}

        messages={messages}
        online={online}
        status={status}

        onInitialPosition={selectInitialPosition}
        onFinalPosition={selectFinalPosition}
        onSendMessage={sendMessage}
      />

    </div>

  );

}


// 메인 웹사이트
function App() {

  const [topics, setTopics] = useState<Topic[]>([]);

  const [selectedId, setSelectedId] =
    useState<number | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");


  // 사용자 정보
  const [user, setUser] =
    useState<AnonymousUser | null>(null);

  const [userLoading, setUserLoading] =
    useState(true);

  const [userError, setUserError] =
    useState("");



  // 최초 접속 시 Oracle 사용자 정보 확인
  useEffect(() => {

    let cancelled = false;

    restoreUser()

      .then((data) => {

        if (!cancelled) {
          setUser(data);
        }

      })

      .catch((error) => {

        if (!cancelled) {

          setUserError(
            error instanceof Error
              ? error.message
              : "사용자 정보를 확인하지 못했습니다."
          );

        }

      })

      .finally(() => {

        if (!cancelled) {
          setUserLoading(false);
        }

      });


    return () => {
      cancelled = true;
    };

  }, []);




  // 사용자 확인 후 토론 주제 불러오기
  useEffect(() => {

    if (!user) return;

    let cancelled = false;

    setLoading(true);

    setError("");

    getTodayTopics()

      .then((data) => {

        if (cancelled) return;

        setTopics(data);

        if (data.length > 0) {
          setSelectedId(data[0].id);
        } else {
          setSelectedId(null);
        }

      })

      .catch((error) => {

        if (!cancelled) {
          setError(error.message);
        }

      })

      .finally(() => {

        if (!cancelled) {
          setLoading(false);
        }

      });


    return () => {
      cancelled = true;
    };

  }, [user]);




  // 사용자 확인 중
  if (userLoading) {

    return (

      <main className="container">

        <p className="state-message">
          사용자 정보를 확인하는 중입니다.
        </p>

      </main>

    );

  }



  // 사용자 확인 실패
  if (userError) {

    return (

      <main className="container">

        <div className="state-message error">

          <h3>사용자 정보를 확인하지 못했습니다.</h3>

          <p>{userError}</p>

          <button
            onClick={() => window.location.reload()}
          >
            다시 시도
          </button>

        </div>

      </main>

    );

  }



  // 최초 접속 시 닉네임 설정
  if (!user) {

    return (

      <NicknameModal onComplete={setUser} />

    );

  }



  // 기존 WebSocket 사용자 형식 유지
  const roomUser: User = {
    id: user.userId,
    nickname: user.nickname,
  };



  // 현재 선택된 토론 주제
  const selectedTopic = topics.find(
    (topic) => topic.id === selectedId
  );



  return (

    <>

      <Header nickname={user.nickname} />

      <main className="container">

        <Hero />

        {loading && (

          <p className="state-message">
            오늘의 토론 주제를 불러오는 중입니다.
          </p>

        )}


        {error && (

          <div className="state-message error">

            {error}

            <p>
              FastAPI 서버가 실행 중인지 확인해 주세요.
            </p>

            <button
              onClick={() => window.location.reload()}
            >
              다시 시도
            </button>

          </div>

        )}


        {!loading && !error && topics.length === 0 && (

          <p className="state-message">
            아직 등록된 토론 주제가 없습니다.
          </p>

        )}


        {topics.length > 0 && (

          <TopicList
            topics={topics}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />

        )}


        {selectedTopic && (

          <RoomContent
            key={selectedTopic.id}
            topic={selectedTopic}
            user={roomUser}
          />

        )}

        {/* 어제의 토론 결과 */}
        <DebateResults />



        <footer className="footer">
          DAILY DEBATE · 서로 다른 생각을 만나는 공간
        </footer>

      </main>

    </>

  );

}

export default App;