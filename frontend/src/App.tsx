
import { useEffect, useState } from "react";

import Header from "./components/Header";
import Hero from "./components/Hero";
import TopicList from "./components/TopicList";
import ArticlePanel from "./components/ArticlePanel";
import PositionSummary from "./components/PositionSummary";
import DebateRoom from "./components/DebateRoom";

import useWebSocket from "./hooks/useWebSocket";
import { getTodayTopics } from "./api/debate";

import type { Topic, User } from "./types/debate";

import "./App.css";


// 익명 사용자 생성
function createUser(): User {
  let id = localStorage.getItem("debate-user-id");
  let nickname = localStorage.getItem("debate-nickname");

  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("debate-user-id", id);
  }

  if (!nickname) {
    nickname =
      "익명토론자" +
      Math.floor(Math.random() * 9000 + 1000);

    localStorage.setItem(
      "debate-nickname",
      nickname
    );
  }

  return {
    id,
    nickname,
  };
}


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
    messages,
    stats,
    online,
    myPosition,
    sendMessage,
    changePosition,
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
        position={myPosition}
        messages={messages}
        online={online}
        status={status}
        onPositionChange={changePosition}
        onSendMessage={sendMessage}
      />

    </div>
  );
}


function App() {
  const [topics, setTopics] = useState<Topic[]>([]);

  const [selectedId, setSelectedId] =
    useState<number | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [user] = useState<User>(createUser);

  useEffect(() => {
    getTodayTopics()
      .then((data) => {
        setTopics(data);

        if (data.length > 0) {
          setSelectedId(data[0].id);
        }
      })
      .catch((error) => {
        setError(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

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
            user={user}
          />
        )}

        <footer className="footer">
          DAILY DEBATE · 서로 다른 생각을 만나는 공간
        </footer>

      </main>
    </>
  );
}

export default App;
