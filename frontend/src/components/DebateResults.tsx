import { useEffect, useState } from "react";

import {
  ChartPie,
  ArrowRight,
  Users,
} from "lucide-react";

import { getYesterdayResults } from "../api/debate";

import type {
  DebateResultsResponse,
} from "../types/debate";


// 찬반 비율 표시 컴포넌트
function VoteBar({
  label,
  agree,
  disagree,
}: {
  label: string;
  agree: number;
  disagree: number;
}) {

  const total = agree + disagree;

  const agreePercent =
    total > 0
      ? Math.round(agree / total * 100)
      : 0;

  const disagreePercent =
    total > 0 ? 100 - agreePercent : 0;


  return (

    <div className="result-vote">

      <strong>{label}</strong>

      <div className="result-vote-bar">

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

      <div className="result-vote-labels">

        <span className="agree-text">
          찬성 {agree}명 ({agreePercent}%)
        </span>

        <span className="disagree-text">
          반대 {disagree}명 ({disagreePercent}%)
        </span>

      </div>

    </div>

  );

}


export default function DebateResults() {

  const [data, setData] =
    useState<DebateResultsResponse | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");


  // 컴포넌트가 실행될 때 결과 조회
  useEffect(() => {

    let cancelled = false;

    getYesterdayResults()

      .then((result) => {

        if (!cancelled) {
          setData(result);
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

  }, []);


  return (

    <section className="panel debate-results">

      <div className="panel-heading">

        <ChartPie size={22} />

        <h2>어제의 토론 결과</h2>

      </div>


      {data && (
        <p className="muted">{data.date}</p>
      )}


      {loading && (
        <p className="muted">
          토론 결과를 불러오는 중입니다.
        </p>
      )}


      {error && (
        <p className="debate-action-error">
          {error}
        </p>
      )}


      {data && data.results.length === 0 && (

        <div className="result-empty">

          <ChartPie size={32} />

          <p>
            아직 발표된 토론 결과가 없습니다.
          </p>

          <small>
            토론 결과는 다음 날 공개됩니다.
          </small>

        </div>

      )}


      <div className="results-grid">

        {data?.results.map((result) => (

          <article
            className="result-card"
            key={result.topicId}
          >

            <h3>{result.title}</h3>

            <div className="result-participants">

              <Users size={16} />

              참여 인원 {result.total}명

            </div>


            <VoteBar
              label="최초 입장"
              agree={result.initialAgree}
              disagree={result.initialDisagree}
            />

            <VoteBar
              label="최종 입장"
              agree={result.finalAgree}
              disagree={result.finalDisagree}
            />


            <div className="result-transitions">

              <div>
                <span className="agree-text">찬성</span>
                <ArrowRight size={14} />
                <span className="agree-text">찬성</span>
                <strong>{result.agreeToAgree}명</strong>
              </div>

              <div>
                <span className="agree-text">찬성</span>
                <ArrowRight size={14} />
                <span className="disagree-text">반대</span>
                <strong>{result.agreeToDisagree}명</strong>
              </div>

              <div>
                <span className="disagree-text">반대</span>
                <ArrowRight size={14} />
                <span className="agree-text">찬성</span>
                <strong>{result.disagreeToAgree}명</strong>
              </div>

              <div>
                <span className="disagree-text">반대</span>
                <ArrowRight size={14} />
                <span className="disagree-text">반대</span>
                <strong>{result.disagreeToDisagree}명</strong>
              </div>

            </div>


            <div className="result-change-rate">

              <span>입장 변경률</span>

              <strong>{result.changeRate}%</strong>

              <small>
                {result.total}명 중
                {" "}
                {result.changed}명이 입장을 변경했습니다.
              </small>

            </div>


            <p className="result-auto-notice">

              최초 입장 자동 유지:
              {" "}
              {result.autoFinalized}명

            </p>

          </article>

        ))}

      </div>

    </section>

  );

}