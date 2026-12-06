
from app.database import get_connection


# Oracle 조회 결과를 기존 프론트엔드 형식으로 변환
def row_to_topic(row):

    description = row[3]

    # Oracle CLOB 데이터 처리
    if hasattr(description, "read"):
        description = description.read()

    return {
        "id": row[0],
        "title": row[1],
        "article_title": row[2] or "",
        "description": description or "",
        "source_url": row[4] or "",
        "category": row[5] or "일반",
        "source_name": row[6] or "",
        "score": row[7],
        "created_date": row[8].date().isoformat(),
        "slot_no": row[9]
    }


# 특정 날짜의 토론 주제 조회
def get_topics_by_date(debate_date):

    with get_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT
                    TOPIC_ID,
                    TITLE,
                    ARTICLE_TITLE,
                    DESCRIPTION,
                    NEWS_URL,
                    CATEGORY,
                    SOURCE_NAME,
                    SCORE,
                    DEBATE_DATE,
                    SLOT_NO
                FROM TOPICS
                WHERE DEBATE_DATE = TO_DATE(
                    :debate_date, 'YYYY-MM-DD'
                )
                ORDER BY SLOT_NO
            """, {
                "debate_date": debate_date
            })

            return [
                row_to_topic(row)
                for row in cursor.fetchall()
            ]


# 이전에 생성된 모든 토론 주제 조회
def get_topic_history():

    with get_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT TITLE
                FROM TOPICS
                ORDER BY DEBATE_DATE DESC, SLOT_NO
            """)

            return [
                row[0]
                for row in cursor.fetchall()
            ]


# 토론 주제 저장
def save_topic(
    title,
    news,
    debate_date,
    slot_no,
    start_at,
    end_at
):

    with get_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute("""
                INSERT INTO TOPICS (
                    TITLE,
                    ARTICLE_TITLE,
                    DESCRIPTION,
                    NEWS_URL,
                    CATEGORY,
                    SOURCE_NAME,
                    SCORE,
                    DEBATE_DATE,
                    SLOT_NO,
                    START_AT,
                    END_AT
                )
                VALUES (
                    :title,
                    :article_title,
                    :description,
                    :news_url,
                    :category,
                    :source_name,
                    :score,
                    TO_DATE(
                        :debate_date,
                        'YYYY-MM-DD'
                    ),
                    :slot_no,
                    TO_TIMESTAMP_TZ(
                        :start_at,
                        'YYYY-MM-DD HH24:MI:SS TZH:TZM'
                    ),
                    TO_TIMESTAMP_TZ(
                        :end_at,
                        'YYYY-MM-DD HH24:MI:SS TZH:TZM'
                    )
                )
            """, {
                "title": title,
                "article_title": news["article_title"],
                "description": news["description"],
                "news_url": news["source_url"],
                "category": news["category"],
                "source_name": news["source_name"],
                "score": news["score"],
                "debate_date": debate_date,
                "slot_no": slot_no,
                "start_at": start_at,
                "end_at": end_at
            })

            connection.commit()
