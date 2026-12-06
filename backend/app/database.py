
import os
import oracledb

from pathlib import Path
from dotenv import load_dotenv


# .env 파일 불러오기
ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(ENV_PATH)


# 데이터베이스 접속 정보
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = int(os.getenv("DB_PORT", "1521"))
DB_SERVICE_NAME = os.getenv("DB_SERVICE_NAME", "FREEPDB1")


# Oracle 데이터베이스 연결
def get_connection():

    dsn = oracledb.makedsn(
        DB_HOST,
        DB_PORT,
        service_name=DB_SERVICE_NAME
    )

    connection = oracledb.connect(
        user=DB_USER,
        password=DB_PASSWORD,
        dsn=dsn
    )

    return connection


# 데이터베이스 연결 테스트
def test_connection():

    try:
        with get_connection() as connection:

            with connection.cursor() as cursor:

                cursor.execute(
                    "SELECT USER, SYSTIMESTAMP FROM DUAL"
                )

                result = cursor.fetchone()

                print("Oracle DB 연결 성공!")
                print("접속 사용자:", result[0])
                print("DB 현재 시간:", result[1])

                cursor.execute("""
                    SELECT TABLE_NAME
                    FROM USER_TABLES
                    ORDER BY TABLE_NAME
                """)

                tables = cursor.fetchall()

                print("\n생성된 테이블:")

                for table in tables:
                    print("-", table[0])

    except oracledb.Error as error:
        print("Oracle DB 연결 실패:", error)
        raise


if __name__ == "__main__":
    test_connection()
