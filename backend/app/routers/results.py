from datetime import timedelta

from fastapi import APIRouter

from app.services.debate_time import get_now

from app.repositories.participant_repository import (
    get_debate_results,
    finalize_expired
)


router = APIRouter(
    prefix="/api/results",
    tags=["Results"]
)


# 어제의 토론 결과 조회
@router.get("/yesterday")
def yesterday_results():

    yesterday = (
        get_now().date() - timedelta(days=1)
    ).isoformat()

    # 종료된 토론의 미확정 입장 처리
    finalize_expired()

    results = get_debate_results(yesterday)

    return {
        "date": yesterday,
        "results": results
    }