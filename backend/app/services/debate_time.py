
import os

from datetime import datetime, time
from zoneinfo import ZoneInfo
from dotenv import load_dotenv

load_dotenv()

# 한국 시간대
KST = ZoneInfo("Asia/Seoul")

# 토론 시작 및 종료 시간
START_TIME = time.fromisoformat(
    os.getenv("DEBATE_START_TIME", "18:00")
)

END_TIME = time.fromisoformat(
    os.getenv("DEBATE_END_TIME", "20:00")
)

if START_TIME >= END_TIME:
    raise ValueError("토론 종료 시간은 시작 시간보다 늦어야 합니다.")


# 현재 한국 시간
def get_now():
    return datetime.now(KST)


# 토론 시작 및 종료 시간 반환
def get_debate_times(debate_date=None):

    if debate_date is None:
        debate_date = get_now().date()

    start_at = datetime.combine(
        debate_date,
        START_TIME,
        tzinfo=KST
    )

    end_at = datetime.combine(
        debate_date,
        END_TIME,
        tzinfo=KST
    )

    return start_at, end_at


# 현재 토론 상태 확인
def get_debate_status(debate_date=None):

    now = get_now()

    start_at, end_at = get_debate_times(
        debate_date
    )

    if now < start_at:
        return "waiting"

    if now >= end_at:
        return "closed"

    return "active"


# 프론트엔드에 전달할 시간 정보
def get_debate_info(debate_date=None):

    start_at, end_at = get_debate_times(
        debate_date
    )

    return {
        "status": get_debate_status(debate_date),
        "startAt": start_at.isoformat(),
        "endAt": end_at.isoformat(),
        "serverTime": get_now().isoformat()
    }
