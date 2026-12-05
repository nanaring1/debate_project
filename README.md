
import os  # 운영체제의 환경변수에 접근
import json  # 추가: Gemini의 JSON 응답 처리
import requests  # 뉴스 API에 데이터 요청
from dotenv import load_dotenv
from google import genai

# 수정: 기존 TopicDB 대신 Oracle DB 함수 불러오기
from database import (
    count_today,
    get_topics,
    save_topic_with_summary
)

load_dotenv(override=True)


class NewsCollector:  # 뉴스 수집 클래스

    def __init__(self):
        self.api_key = os.getenv("NEWSDATA_API_KEY")

    def get_news(self, country="kr", language="ko",
                 category=None, q=None, size=10):

        # API 서버에 전달할 검색 조건
        params = {
            "apikey": self.api_key,
            "country": country,
            "language": language,
            "size": min(size, 10)
        }

        # 카테고리가 지정된 경우 검색 조건에 추가
        if category:
            params["category"] = category

        # 검색 키워드가 지정된 경우 추가
        if q:
            params["q"] = q

        url = "https://newsdata.io/api/1/latest"

        # HTTP GET 방식으로 뉴스 데이터 요청
        response = requests.get(
            url,
            params=params,
            timeout=15
        )

        response.raise_for_status()

        # 서버 응답을 파이썬 객체로 변환
        data = response.json()

        return data.get("results", [])


class TextSummarizer:

    def calculate_score(self, sentence):

        score = len(sentence)

        # 대학생이 관심을 가질 만한 키워드
        important_keywords = [
            '취업', '기업', '인턴', '스펙',
            '최저임금', '물가', '생활비', '주식',
            '등록금', '학점', '장학금', '가상화폐',
            '청년지원', '결혼', '데이트', '연애',
            'AI', '면접', '과제', '딥페이크',
            '일자리', '숏폼', 'SNS', '자취',
            '알바', '기숙사', '아르바이트', '정년',
            '배달비', '구독서비스', '가성비',
            '병역', '청년정책'
        ]

        # 키워드 종류당 5점 부여
        for keyword in important_keywords:
            if keyword in sentence:
                score += 5

        return score

    def process_news(self, country="kr", language="ko",
                     category=None, q=None, size=10):

        collector = NewsCollector()

        articles = collector.get_news(
            country=country,
            language=language,
            category=category,
            q=q,
            size=size
        )

        summaries = []

        for article in articles:

            title = article.get("title") or ""

            description = article.get("description") or ""

            # 추가: 뉴스 기사 URL 수집
            news_url = article.get("link") or ""

            if not description.strip():
                continue

            score = self.calculate_score(description)

            summaries.append({
                "title": title,
                "summary": description,
                "score": score,
                "news_url": news_url  # 추가
            })

        return summaries

    def ai_summarize(self, text):

        if not text or not text.strip():
            return None

        client = genai.Client(
            api_key=os.getenv("GEMINI_API_KEY")
        )

        # 수정: 토론 주제와 기사 요약문을 함께 생성
        prompt = f"""
        다음 뉴스 기사 정보를 분석해줘.

        1. 찬성과 반대가 가능한 토론 주제 하나를 생성해줘.
        2. 기사 내용을 3~5문장으로 요약해줘.
        3. 제공된 기사에 없는 사실은 추가하지 마.
        4. 토론 주제는 500자 이내로 작성해줘.

        다음 JSON 형식으로 반환해줘.

        {{
            "topic": "토론 주제",
            "summary": "기사 요약문"
        }}

        뉴스 기사 정보:
        {text}
        """

        response = client.models.generate_content(
            model="gemini-3.1-flash-lite",
            contents=prompt,
            config={
                "response_mime_type": "application/json"
            }
        )

        # 추가: JSON 응답을 딕셔너리로 변환
        try:
            result = json.loads(response.text or "")

            if not isinstance(result, dict):
                return None

            topic = result.get("topic")
            summary = result.get("summary")

            if not isinstance(topic, str):
                return None

            if not isinstance(summary, str):
                return None

            if not topic.strip() or not summary.strip():
                return None

            if len(topic.strip()) > 500:
                return None

            return {
                "topic": topic.strip(),
                "summary": summary.strip()
            }

        except json.JSONDecodeError:
            print("Gemini 응답 변환 실패")
            return None

    def is_duplicate(self, new_topic, old_topics):

        # 기존 토론 주제가 없다면 중복 없음
        if not old_topics:
            return False

        # 완전히 동일한 문장인지 확인
        if new_topic in old_topics:
            return True

        client = genai.Client(
            api_key=os.getenv("GEMINI_API_KEY")
        )

        prompt = f"""
        새로운 토론 주제:
        {new_topic}

        기존 토론 주제 목록:
        {chr(10).join(old_topics)}

        새로운 토론 주제가 기존 토론 주제와
        의미상 동일한지 판단해줘.

        표현이 다르더라도 핵심 논점이 같으면
        중복으로 판단해.

        같은 분야라도 핵심 논점이 다르면
        중복이 아니야.

        중복이면 YES,
        중복이 아니면 NO만 출력해.
        """

        response = client.models.generate_content(
            model="gemini-3.1-flash-lite",
            contents=prompt
        )

        result = (response.text or "").strip().upper()

        if result not in ("YES", "NO"):
            raise ValueError("중복 검사 응답 오류")

        return result == "YES"


# 메인 프로그램
def main():

    summarizer = TextSummarizer()

    # 수정: Oracle에서 오늘 생성된 주제 개수 조회
    count = count_today()

    if count >= 3:
        print("오늘의 토론 주제가 이미 생성되었습니다.")
        return

    summaries = summarizer.process_news(
        country="kr",
        language="ko",
        category=None,
        q=None,
        size=10
    )

    # 점수가 높은 기사부터 정렬
    summaries.sort(
        key=lambda news: news["score"],
        reverse=True
    )

    for news in summaries:

        # 하루 3개 생성 시 반복 종료
        if count >= 3:
            break

        # 수정: 기사 제목과 설명을 Gemini에 전달
        ai_result = summarizer.ai_summarize(
            news["title"] + "\n" + news["summary"]
        )

        if not ai_result:
            continue

        # 추가: 토론 주제와 요약문 분리
        topic = ai_result["topic"]
        summary_text = ai_result["summary"]

        # 수정: Oracle에서 과거 토론 주제 조회
        old_topics = get_topics()

        # 중복 여부 검사
        if summarizer.is_duplicate(topic, old_topics):
            print("중복 주제 제외:", topic)
            continue

        # 수정: Oracle에 토론 주제와 요약문 동시 저장
        topic_id = save_topic_with_summary(
            title=topic,
            news_url=news["news_url"],
            summary_text=summary_text
        )

        count += 1

        print("토론방 ID:", topic_id)
        print("기사 제목:", news["title"])
        print("기사 URL:", news["news_url"])
        print("Gemini 요약:", summary_text)
        print("토론 주제:", topic)
        print("점수:", news["score"])
        print("오늘 생성 개수:", count)
        print("Oracle DB 저장 완료!")
        print("-" * 50)

    if count < 3:
        print("후보 기사 부족으로 3개를 채우지 못했습니다.")


if __name__ == "__main__":
    main()
