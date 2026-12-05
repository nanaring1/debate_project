
import { ChartPie } from "lucide-react";
import type { PositionStats } from "../types/debate";

interface PositionSummaryProps {
  stats: PositionStats;
}

export default function PositionSummary({
  stats,
}: PositionSummaryProps) {
  const total =
    stats.agree + stats.disagree + stats.neutral;

  const percent = (value: number) =>
    total === 0 ? 0 : Math.round((value / total) * 100);

  return (
    <section className="panel">
      <div className="panel-heading">
        <ChartPie size={20} />
        <h2>현재 입장 집계</h2>
      </div>

      <p className="muted">참여 인원 {total}명</p>

      <div className="vote-bar">
        <div
          className="agree-bar"
          style={{ width: `${percent(stats.agree)}%` }}
        />
        <div
          className="disagree-bar"
          style={{ width: `${percent(stats.disagree)}%` }}
        />
        <div
          className="neutral-bar"
          style={{ width: `${percent(stats.neutral)}%` }}
        />
      </div>

      <div className="vote-legend">
        <div>
          <span className="agree-text">찬성</span>
          <strong>{percent(stats.agree)}%</strong>
          <small>{stats.agree}명</small>
        </div>

        <div>
          <span className="disagree-text">반대</span>
          <strong>{percent(stats.disagree)}%</strong>
          <small>{stats.disagree}명</small>
        </div>

        <div>
          <span className="muted">중립</span>
          <strong>{percent(stats.neutral)}%</strong>
          <small>{stats.neutral}명</small>
        </div>
      </div>
    </section>
  );
}
