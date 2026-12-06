from app.database import get_connection


# 채팅 메시지 저장
def save_message(topic_id, user_id, content):

    with get_connection() as conn, conn.cursor() as cur:

        # 참여 여부 및 최종 입장 확인
        cur.execute("""
            SELECT FINAL_POSITION
            FROM PARTICIPANTS
            WHERE USER_ID = :b_user_id
            AND TOPIC_ID = :b_topic_id
            FOR UPDATE
        """, {
            "b_user_id": user_id,
            "b_topic_id": topic_id
        })

        row = cur.fetchone()

        # 최초 입장 미선택 또는 최종 입장 확정
        if row is None or row[0] is not None:
            return False

        # 채팅 메시지 저장
        cur.execute("""
            INSERT INTO MESSAGES (
                USER_ID,
                TOPIC_ID,
                MESSAGE
            )
            SELECT
                :b_user_id,
                TOPIC_ID,
                :b_content
            FROM TOPICS
            WHERE TOPIC_ID = :b_topic_id
            AND SYSTIMESTAMP >= START_AT
            AND SYSTIMESTAMP < END_AT
        """, {
            "b_user_id": user_id,
            "b_topic_id": topic_id,
            "b_content": content
        })

        changed = cur.rowcount > 0

        conn.commit()

        return changed


# 최근 채팅 메시지 조회
def load_messages(topic_id):

    with get_connection() as conn, conn.cursor() as cur:

        cur.execute("""
            SELECT
                m.MESSAGE_ID,
                u.CLIENT_UUID,
                u.NICKNAME,
                m.MESSAGE,
                p.INITIAL_POSITION,
                m.SENT_AT
            FROM MESSAGES m
            JOIN USERS u
                ON u.USER_ID = m.USER_ID
            JOIN PARTICIPANTS p
                ON p.USER_ID = m.USER_ID
                AND p.TOPIC_ID = m.TOPIC_ID
            WHERE m.TOPIC_ID = :b_topic_id
            ORDER BY
                m.SENT_AT DESC,
                m.MESSAGE_ID DESC
            FETCH FIRST 200 ROWS ONLY
        """, {
            "b_topic_id": topic_id
        })

        return [
            {
                "id": str(r[0]),
                "userId": r[1],
                "nickname": r[2],
                "content": r[3],
                "position": r[4],
                "createdAt": r[5].isoformat()
            }
            for r in reversed(cur.fetchall())
        ]