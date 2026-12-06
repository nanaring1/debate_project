
from datetime import date

from app.services.news_collector import NewsSelector
from app.services.ai_service import AIService
from app.services.debate_time import get_debate_times

from app.repositories.topic_repository import (
    get_topics_by_date,
    get_topic_history,
    save_topic
)


def generate_daily_topics(debate_date):

    # 이미 저장된 오늘의 토론 주제 조회
    topics = get_topics_by_date(debate_date)

    if len(topics) >= 3:

        print("이미 오늘의 토론 주제가 존재합니다.")

        return topics

    print("오늘의 토론 주제를 생성합니다.")

    selector = NewsSelector()
    ai = AIService()

    # 뉴스 기사 수집
    articles = selector.process_news(size=10)

    # 과거 토론 주제 조회
    topic_history = get_topic_history()

    # 이미 사용한 기사 확인
    used_articles = {
        topic["article_title"]
        for topic in topics
    }

    # 이미 사용한 당일 토론방 번호
    used_slots = {
        topic["slot_no"]
        for topic in topics
    }

    # 사용 가능한 토론방 번호
    available_slots = [
        slot for slot in range(1, 4)
        if slot not in used_slots
    ]

    # 토론 시작 및 종료 시간
    start_at, end_at = get_debate_times(
        date.fromisoformat(debate_date)
    )

    start_at = start_at.isoformat(
        sep=" ",
        timespec="seconds"
    )

    end_at = end_at.isoformat(
        sep=" ",
        timespec="seconds"
    )

    for news in articles:

        if not available_slots:
            break

        if news["article_title"] in used_articles:
            continue

        try:

            # Gemini 토론 주제 생성
            title = ai.generate_topic(news)

            if len(title) > 500:
                continue

            # 이전 토론 주제와 중복 검사
            if ai.is_duplicate(title, topic_history):

                print("중복된 토론 주제:", title)

                continue

        except Exception as error:

            print(
                "AI 주제 생성 실패:",
                type(error).__name__
            )

            continue

        slot_no = available_slots[0]

        # Oracle 데이터베이스에 저장
        save_topic(
            title=title,
            news=news,
            debate_date=debate_date,
            slot_no=slot_no,
            start_at=start_at,
            end_at=end_at
        )

        available_slots.pop(0)

        topic_history.append(title)

        used_articles.add(
            news["article_title"]
        )

        print("DB 저장 성공:", title)

    # 저장된 토론 주제 다시 조회
    topics = get_topics_by_date(debate_date)

    print("현재 토론 주제 개수:", len(topics))

    return topics
