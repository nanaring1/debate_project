import os #운영체제의 환경변수에 접근
import requests #뉴스 API에 데이터 요청
from dotenv import load_dotenv #.env 파일을 읽기 위한 함수 불러오기
from google import genai # 오픈형 ai를 사용하기 위한 클래스 불러오기
load_dotenv(override=True) # .env파일의 환경변수 불러오기


class NewsCollector: # 뉴스 수집 클래스
    def __init__(self):
        self.api_key = os.getenv("NEWSDATA_API_KEY") # 환경변수에서 API키를 가져와서 객체 내부에 저장

    def get_news(self, country="kr", language="ko", category=None, q=None, size=10):
        # kr=한국 국가코드, ko=한국어
        params = {
            "apikey": self.api_key, "country": country, "language": language, "size": min(size, 3)
        } #api 서버에 전달할 검색 조건을 저장, 요청하는 기사 수가 최대 10개를 넘지 않도록

        if category:
            params["category"] = category # 카테고리나 검색 키워드가 지정된 경우에만 검색 조건에 추가
        if q:
            params["q"] = q

        url = "https://newsdata.io/api/1/latest"

        response = requests.get(url, params=params, timeout=15)
        # HTTP GET 방식으로 뉴스데이터 요청, 앞 설정에서의 검색 조건 전달, 대기 시간 15로 설정
        response.raise_for_status() # 오류 발생 시 예외 처리

        data = response.json() # 서버에서 받은 데이터를 파이썬 객체로 변환

        return data.get("results", [])
        # 전체 응답에서 results에 해당하는 뉴스 기사 목록만 반환, 없다면 []를 반환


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
        ] # 대학생이 관심을 가질만한 키워드를 리스트 형태로 저장

        for keyword in important_keywords:
            if keyword in sentence:
                score += 5
                # 기사 내용에 키워드가 포함되면 키워드 종류당 5점씩 부여, 위의 키워드를 바탕으로 얼마나 대학생과 연관이 있는지 점수 계산


        return score

    def process_news(self, country="kr", language="ko",
                     category=None, q=None, size=10):

        collector = NewsCollector() #TextSummarizer 클래스 내부에서 News~ 객체를 생성

        articles = collector.get_news( #get_news 함수를 호출해서 뉴스 데이터 가져오기
            country=country,
            language=language,
            category=category,
            q=q,
            size=size
        )

        summaries = []

        for article in articles:
            title = article.get("title") or ""
            description = article.get("description") or "" # api에서 제공한 기사 설명

            if not description.strip():
                continue

            score = self.calculate_score(description)

            summaries.append({
                "title": title,
                "summary": description,
                "score": score
            })

        return summaries


    def ai_summarize(self, text):
        # 기사 내용이 비어 있는지 확인
        if not text or not text.strip():
            return "기사 내용이 없습니다."

        # Gemini API 객체 생성
        client = genai.Client(
            api_key=os.getenv("GEMINI_API_KEY")
        )

        # Gemini API에 기사 내용 전달
        response = client.models.generate_content(
            model="gemini-3.1-flash-lite",
            contents=f"뉴스 기사를 토론주제의 형식에 맞게 바꿔줘. 토론 주제는 하나만을 생성해줘.\n\n{text}"
        )

        # AI가 생성한 결과 반환
        return response.text



summarizer = TextSummarizer() #T 클래스의 객체를 생성하고 s라는 변수에 저장

summaries = summarizer.process_news(
    country="kr",
    language="ko",
    category=None,
    q=None,
    size=10
)

for news in summaries:
    print("API 입력값:", repr(news["summary"]))

    ai_result = summarizer.ai_summarize(news["summary"])

    print("제목:", news["title"])
    print("내용 요약:", news["summary"])
    print("AI 요약:", ai_result)
    print("점수:", news["score"])
    print("-" * 50)
