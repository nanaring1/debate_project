
import os
import requests

from dotenv import load_dotenv

load_dotenv()


# 뉴스 수집 클래스
class NewsCollector:

    def __init__(self):

        self.api_key = os.getenv("NEWSDATA_API_KEY")

        if not self.api_key:
            raise ValueError("뉴스 API 키가 없습니다.")

    def get_news(
        self,
        country="kr",
        language="ko",
        category=None,
        q=None,
        size=10
    ):

        params = {
            "apikey": self.api_key,
            "country": country,
            "language": language,
            "size": min(size, 10)
        }

        if category:
            params["category"] = category

        if q:
            params["q"] = q

        url = "https://newsdata.io/api/1/latest"

        response = requests.get(
            url,
            params=params,
            timeout=15
        )

        response.raise_for_status()

        data = response.json()

        if data.get("status") == "error":
            raise RuntimeError("뉴스 API 요청 실패")

        return data.get("results", [])


# 대학생 관심 기사 선정 클래스
class NewsSelector:

    def calculate_score(self, sentence):

        score = len(sentence)

        important_keywords = [
            "취업", "기업", "인턴", "스펙",
            "최저임금", "물가", "생활비", "주식",
            "등록금", "학점", "장학금", "가상화폐",
            "청년지원", "결혼", "데이트", "연애",
            "AI", "면접", "과제", "딥페이크",
            "일자리", "숏폼", "SNS", "자취",
            "알바", "기숙사", "아르바이트",
            "정년", "배달비", "구독서비스",
            "가성비", "병역", "청년정책"
        ]

        for keyword in important_keywords:

            if keyword in sentence:
                score += 5

        return score

    def process_news(
        self,
        country="kr",
        language="ko",
        category=None,
        q=None,
        size=10
    ):

        collector = NewsCollector()

        articles = collector.get_news(
            country=country,
            language=language,
            category=category,
            q=q,
            size=size
        )

        selected_news = []

        for article in articles:

            title = article.get("title") or ""

            description = article.get("description") or ""

            if not description.strip():
                continue

            score = self.calculate_score(description)

            categories = article.get("category") or []

            selected_news.append({
                "article_title": title,
                "description": description,
                "category": categories[0] if categories else "일반",
                "source_url": article.get("link") or "",
                "source_name": article.get("source_name") or "",
                "score": score
            })

        selected_news.sort(
            key=lambda news: news["score"],
            reverse=True
        )

        return selected_news
