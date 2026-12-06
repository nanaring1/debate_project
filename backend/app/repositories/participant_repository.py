import oracledb

from app.database import get_connection


# 최초 찬반 입장 저장
def select_initial(topic_id, user_id, position):

    with get_connection() as conn, conn.cursor() as cur:

        try:

            cur.execute("""
                INSERT INTO PARTICIPANTS (
                    USER_ID,
                    TOPIC_ID,
                    INITIAL_POSITION
                )
                SELECT
                    :b_user_id,
                    TOPIC_ID,
                    :b_position
                FROM TOPICS
                WHERE TOPIC_ID = :b_topic_id
                AND SYSTIMESTAMP >= START_AT
                AND SYSTIMESTAMP < END_AT
            """, {
                "b_user_id": user_id,
                "b_topic_id": topic_id,
                "b_position": position
            })

            changed = cur.rowcount > 0

            conn.commit()

            return changed

        except oracledb.IntegrityError as exc:

            if exc.args[0].code == 1:
                return False

            raise


# 최종 찬반 입장 저장
def select_final(topic_id, user_id, position):

    with get_connection() as conn, conn.cursor() as cur:

        cur.execute("""
            UPDATE PARTICIPANTS p
            SET
                FINAL_POSITION = :b_position,
                FINALIZED_AT = SYSTIMESTAMP,
                AUTO_FINALIZED = 0
            WHERE USER_ID = :b_user_id
            AND TOPIC_ID = :b_topic_id
            AND FINAL_POSITION IS NULL
            AND EXISTS (
                SELECT 1
                FROM TOPICS t
                WHERE t.TOPIC_ID = p.TOPIC_ID
                AND SYSTIMESTAMP >= t.START_AT
                AND SYSTIMESTAMP < t.END_AT
            )
        """, {
            "b_user_id": user_id,
            "b_topic_id": topic_id,
            "b_position": position
        })

        changed = cur.rowcount > 0

        conn.commit()

        return changed


# 종료된 토론 자동 입장 확정
def finalize_expired():

    with get_connection() as conn, conn.cursor() as cur:

        cur.execute("""
            UPDATE PARTICIPANTS p
            SET
                FINAL_POSITION = INITIAL_POSITION,
                AUTO_FINALIZED = 1,
                FINALIZED_AT = SYSTIMESTAMP
            WHERE FINAL_POSITION IS NULL
            AND EXISTS (
                SELECT 1
                FROM TOPICS t
                WHERE t.TOPIC_ID = p.TOPIC_ID
                AND SYSTIMESTAMP >= t.END_AT
            )
        """)

        count = cur.rowcount

        conn.commit()

        return count


# 토론방 참여자 정보 조회
def load_participants(topic_id):

    with get_connection() as conn, conn.cursor() as cur:

        cur.execute("""
            SELECT
                u.CLIENT_UUID,
                p.INITIAL_POSITION,
                p.FINAL_POSITION,
                p.AUTO_FINALIZED,
                p.JOINED_AT,
                p.FINALIZED_AT
            FROM PARTICIPANTS p
            JOIN USERS u
                ON u.USER_ID = p.USER_ID
            WHERE p.TOPIC_ID = :b_topic_id
        """, {
            "b_topic_id": topic_id
        })

        return {
            r[0]: {
                "initialPosition": r[1],
                "finalPosition": r[2],
                "isFinalized": r[2] is not None,
                "autoFinalized": bool(r[3]),
                "joinedAt": r[4].isoformat(),
                "finalizedAt": (
                    r[5].isoformat() if r[5] else None
                )
            }
            for r in cur
        }
        # 특정 날짜의 토론 결과 집계
def get_debate_results(debate_date):

    with get_connection() as conn, conn.cursor() as cur:

        cur.execute("""
            SELECT
                t.TOPIC_ID,
                t.TITLE,

                COUNT(p.USER_ID),

                COUNT(CASE
                    WHEN p.INITIAL_POSITION = 'agree'
                    THEN 1
                END),

                COUNT(CASE
                    WHEN p.INITIAL_POSITION = 'disagree'
                    THEN 1
                END),

                COUNT(CASE
                    WHEN p.FINAL_POSITION = 'agree'
                    THEN 1
                END),

                COUNT(CASE
                    WHEN p.FINAL_POSITION = 'disagree'
                    THEN 1
                END),

                COUNT(CASE
                    WHEN p.INITIAL_POSITION = 'agree'
                    AND p.FINAL_POSITION = 'agree'
                    THEN 1
                END),

                COUNT(CASE
                    WHEN p.INITIAL_POSITION = 'agree'
                    AND p.FINAL_POSITION = 'disagree'
                    THEN 1
                END),

                COUNT(CASE
                    WHEN p.INITIAL_POSITION = 'disagree'
                    AND p.FINAL_POSITION = 'agree'
                    THEN 1
                END),

                COUNT(CASE
                    WHEN p.INITIAL_POSITION = 'disagree'
                    AND p.FINAL_POSITION = 'disagree'
                    THEN 1
                END),

                COUNT(CASE
                    WHEN p.AUTO_FINALIZED = 1
                    THEN 1
                END)

            FROM TOPICS t

            LEFT JOIN PARTICIPANTS p
                ON t.TOPIC_ID = p.TOPIC_ID

            WHERE t.DEBATE_DATE =
                TO_DATE(:b_date, 'YYYY-MM-DD')

            AND t.END_AT <= SYSTIMESTAMP

            GROUP BY
                t.TOPIC_ID,
                t.TITLE,
                t.SLOT_NO

            ORDER BY t.SLOT_NO

        """, {
            "b_date": debate_date
        })

        results = []

        for row in cur:

            total = row[2]

            changed = row[8] + row[9]

            maintained = row[7] + row[10]

            results.append({
                "topicId": row[0],
                "title": row[1],

                "total": total,

                "initialAgree": row[3],
                "initialDisagree": row[4],

                "finalAgree": row[5],
                "finalDisagree": row[6],

                "agreeToAgree": row[7],
                "agreeToDisagree": row[8],

                "disagreeToAgree": row[9],
                "disagreeToDisagree": row[10],

                "changed": changed,
                "maintained": maintained,

                "autoFinalized": row[11],

                "changeRate": (
                    round(changed / total * 100, 1)
                    if total > 0 else 0
                )
            })

        return results