
import { FileText } from "lucide-react";
import type { Topic } from "../types/debate";

interface ArticlePanelProps {
  topic: Topic;
}

export default function ArticlePanel({
  topic,
}: ArticlePanelProps) {
  return (
    <section className="panel article-panel">
      <div className="panel-heading">
        <FileText size={20} />
        <h2>기사 요약</h2>
      </div>

      <span className="category">
        {topic.category}
      </span>

      <h3>{topic.article_title}</h3>

      <p className="article-summary">
        {topic.summary}
      </p>

      <div className="issues">
        <h4>핵심 쟁점</h4>

        {topic.issues.map((issue, index) => (
          <div className="issue-item" key={index}>
            <span>{index + 1}</span>
            <p>{issue}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
