import { ChartPie } from "lucide-react";

import type { PositionStats } from "../types/debate";


interface PositionSummaryProps {
  stats: PositionStats;
}


export default function PositionSummary({
  stats,
}: PositionSummaryProps) {

  const total = stats.agree + stats.disagree;

  const agreePercent =
    total === 0
      ? 0
      : Math.round(
          (stats.agree / total) * 100
        );

  const disagreePercent =
    total === 0
      ? 0
      : 100 - agreePercent;


  return (

    <section className="panel">

      <div className="panel-heading">

        <ChartPie size={20} />

        <h2>최초 입장 집계</h2>

      </div>


      <p className="muted">
        참여 인원 {total}명
      </p>


      <div className="vote-bar">

        <div
          className="agree-bar"
          style={{
            width: `${agreePercent}%`,
          }}
        />

        <div
          className="disagree-bar"
          style={{
            width: `${disagreePercent}%`,
          }}
        />

      </div>


      <div className="vote-legend two-positions">

        <div>

          <span className="agree-text">
            찬성
          </span>

          <strong>{agreePercent}%</strong>

          <small>{stats.agree}명</small>

        </div>


        <div>

          <span className="disagree-text">
            반대
          </span>

          <strong>{disagreePercent}%</strong>

          <small>{stats.disagree}명</small>

        </div>

      </div>


      <p className="position-summary-notice">

        최초 입장을 기준으로 집계됩니다.
        최종 토론 결과는 다음 날 공개됩니다.

      </p>

    </section>

  );

}