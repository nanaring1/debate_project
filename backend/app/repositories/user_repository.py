
import oracledb

from app.database import get_connection


# Oracle 조회 결과를 JSON 형식으로 변환
def row_to_user(row):

    return {
        "id": row[0],
        "userId": row[1],
        "nickname": row[2],
        "createdAt": row[3].isoformat()
    }


# UUID로 사용자 조회
def get_user_by_uuid(client_uuid):

    with get_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT
                    USER_ID,
                    CLIENT_UUID,
                    NICKNAME,
                    CREATED_AT
                FROM USERS
                WHERE CLIENT_UUID = :client_uuid
            """, {
                "client_uuid": client_uuid
            })

            row = cursor.fetchone()

            if row is None:
                return None

            return row_to_user(row)


# 닉네임으로 사용자 조회
def get_user_by_nickname(nickname):

    with get_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT
                    USER_ID,
                    CLIENT_UUID,
                    NICKNAME,
                    CREATED_AT
                FROM USERS
                WHERE NICKNAME = :nickname
            """, {
                "nickname": nickname
            })

            row = cursor.fetchone()

            if row is None:
                return None

            return row_to_user(row)


# 신규 사용자 등록
def register_user(client_uuid, nickname):

    # 이미 등록된 UUID 확인
    existing_user = get_user_by_uuid(client_uuid)

    if existing_user:

        if existing_user["nickname"] != nickname:

            raise ValueError(
                "등록된 닉네임은 변경할 수 없습니다."
            )

        return existing_user

    # 닉네임 중복 확인
    if get_user_by_nickname(nickname):

        raise ValueError(
            "이미 사용 중인 닉네임입니다."
        )

    try:

        with get_connection() as connection:

            with connection.cursor() as cursor:

                cursor.execute("""
                    INSERT INTO USERS (
                        CLIENT_UUID,
                        NICKNAME
                    )
                    VALUES (
                        :client_uuid,
                        :nickname
                    )
                """, {
                    "client_uuid": client_uuid,
                    "nickname": nickname
                })

                connection.commit()

    except oracledb.IntegrityError as error:

        # 동시 등록 시 UNIQUE 제약조건 충돌 처리
        if error.args[0].code != 1:
            raise

        existing_user = get_user_by_uuid(client_uuid)

        if existing_user:

            if existing_user["nickname"] == nickname:
                return existing_user

            raise ValueError(
                "등록된 닉네임은 변경할 수 없습니다."
            ) from error

        raise ValueError(
            "이미 사용 중인 닉네임입니다."
        ) from error

    return get_user_by_uuid(client_uuid)
