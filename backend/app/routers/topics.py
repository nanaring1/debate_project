
from fastapi import APIRouter

router = APIRouter(
    prefix="/api/topics",
    tags=["Topics"]
)

topics = [
    {
        "id": 1,
        "category": "일자리 · 교육",
        "title": "기업 현장실습에 최저 보수를 정해야 할까?",
        "article_title": "대학 현장실습 보수 논쟁",
        "summary": "현장실습 학생에게 일정 수준의 보수를 지급해야 한다는 의견이 제기됐다.",
        "issues": [
            "학생의 정당한 보상",
            "기업의 경제적 부담",
            "현장실습 기회 감소 가능성"
        ]
    },
    {
        "id": 2,
        "category": "캠퍼스 · 환경",
        "title": "교내 카페의 일회용 컵에 보증금을 받아야 할까?",
        "article_title": "대학 일회용품 사용 논쟁",
        "summary": "환경 보호를 위한 일회용 컵 보증금 제도 도입 논쟁이다.",
        "issues": [
            "환경 보호",
            "학생들의 경제적 부담",
            "다회용 컵 사용 활성화"
        ]
    },
    {
        "id": 3,
        "category": "청년 · 주거",
        "title": "대학 기숙사 선발에 통학 시간을 우선해야 할까?",
        "article_title": "대학 기숙사 선발 기준 논쟁",
        "summary": "기숙사 선발 시 통학 거리를 우선해야 한다는 의견이 제기됐다.",
        "issues": [
            "장거리 통학생의 편의",
            "선발 기준의 공정성",
            "성적 중심 선발 기준"
        ]
    }
]

@router.get("/today")
def get_today_topics():
    return topics
