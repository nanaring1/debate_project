
from fastapi import APIRouter, HTTPException

from app.services.topic_store import get_today_topics

from app.services.debate_time import get_debate_info


router = APIRouter(

    prefix="/api/topics",

    tags=["Topics"]
)


# 오늘의 토론 주제
@router.get("/today")
def today_topics():

    try:

        return get_today_topics()

    except Exception as error:

        print(
            "뉴스 API 오류:",
            type(error).__name__
        )

        raise HTTPException(

            status_code=503,

            detail="토론 주제를 생성하지 못했습니다."
        )


# 오늘의 토론 시간 정보
@router.get("/schedule")
def debate_schedule():

    return get_debate_info()
