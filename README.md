import os
import requests
from dotenv import load_dotenv
from openai import OpenAI
load_dotenv()

load_dotenv()

class NewsCollector:
    def __init__(self):
        self.api_key = os.getenv("NEWSDATA_API_KEY")

    def get_news(self, country="kr", language="ko", category=None, q=None, size=10):
        # kr=한국 국가코드, ko=한국어
        params = {
            "apikey": self.api_key, "country": country, "language": language, "size": min(size, 10)
        }

        if category:
            params["category"] = category
        if q:
            params["q"] = q

        url = "https://newsdata.io/api/1/latest"

        response = requests.get(url, params=params, timeout=15)
        response.raise_for_status()

        data = response.json()

        return data.get("results", [])

class TextSummarizer:
    def calculate_score(self, sentence):
        score = len(sentence)

        # 한국어 뉴스 키워드 가중치
        important_keywords = [
            '취업', '기업', '인턴', '스펙', '최저임금', '물가', '생활비', '주식',
            '등록금', '학점', '장학금', '가상화폐', '청년지원', '결혼', '데이트', '연애',
            'AI', '면접', '과제', '딥페이크', '일자리', '숏폼', 'SNS', '자취',
            '알바', '기숙사', '아르바이트', '정년', '배달비', '구독서비스', '가성비', '병역',
            '청년정책'
        ]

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

            score = self.calculate_score(description)

            summaries.append({
                "title": title,
                "summary": description,
                "score": score
            })

        return summaries

    def ai_summarize(self, text):
        client = OpenAI()

        response = openai.ChatCompletion.create(
            medel="qpt-6.2-astra",
            instructions="뉴스 기사를 토론주제의 형식에 맞게 바꿔줘.",
            input=text
        )
        return response.output_text


summarizer = TextSummarizer()

summaries = summarizer.process_news(
    country="kr",
    language="ko",
    category=None,
    q=None,
    size=10
)

for news in summaries:
    ai_result = summarizer.ai_summarize(news["summary"])

    print("제목:", news["title"])
    print("내용 요약:", news["summary"])
    print("AI 요약:", ai_result)
    print("점수:", news["score"])
    print("-" * 50)

import openai
