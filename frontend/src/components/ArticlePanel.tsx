
import { FileText, ExternalLink } from "lucide-react";
import type { Topic } from "../types/debate";

interface ArticlePanelProps {
  topic: Topic;
}

export default function ArticlePanel({
  topic,
}: ArticlePanelProps) {

  const validSource = /^https?:\/\//i.test(
    topic.source_url || ""
  );

  return (
    <section className="panel article-panel">

      <div className="panel-heading">
        <FileText size={20} />
        <h2>관련 뉴스 기사</h2>
      </div>

      <span className="category">
        {topic.category}
      </span>

      <h3>{topic.article_title}</h3>

      <p className="article-source">
        출처: {topic.source_name || "뉴스 제공처"}
      </p>

      <p className="article-summary">
        {topic.description}
      </p>

      {validSource && (
        <a
          href={topic.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="article-link"
        >
          기사 원문 읽기
          <ExternalLink size={15} />
        </a>
      )}

    </section>
  );
}
