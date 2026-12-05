
import type { Topic } from "../types/debate";
import { ArrowUpRight } from "lucide-react";

interface TopicListProps {
  topics: Topic[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export default function TopicList({
  topics,
  selectedId,
  onSelect,
}: TopicListProps) {
  return (
    <section className="topic-section">
      <div className="section-heading">
        <h2>오늘의 토론 주제</h2>
        <span>{topics.length}개의 토론방</span>
      </div>

      <div className="topic-grid">
        {topics.map((topic, index) => (
          <button
            key={topic.id}
            className={`topic-card ${
              selectedId === topic.id ? "active" : ""
            }`}
            onClick={() => onSelect(topic.id)}
          >
            <div className="topic-top">
              <span>TOPIC 0{index + 1}</span>
              <ArrowUpRight size={18} />
            </div>

            <span className="category">
              {topic.category}
            </span>

            <h3>{topic.title}</h3>
          </button>
        ))}
      </div>
    </section>
  );
}
