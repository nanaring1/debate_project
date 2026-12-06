
from datetime import datetime
from zoneinfo import ZoneInfo
from threading import Lock

from app.services.topic_generator import (
    generate_daily_topics
)

from app.repositories.topic_repository import (
    get_topics_by_date
)


KST = ZoneInfo("Asia/Seoul")

lock = Lock()


# 한국 기준 오늘 날짜
def get_today_date():

    return datetime.now(KST).date().isoformat()


# 오늘의 토론 주제 조회
def get_today_topics():

    with lock:

        today = get_today_date()

        topics = get_topics_by_date(today)

        # 이미 3개 존재하면 DB에서 바로 반환
        if len(topics) >= 3:

            return topics

        # 부족한 경우에만 새로 생성
        return generate_daily_topics(today)


# 현재 유효한 토론방 번호 조회
def get_valid_room_ids():

    today = get_today_date()

    topics = get_topics_by_date(today)

    return {
        topic["id"]
        for topic in topics
    }
