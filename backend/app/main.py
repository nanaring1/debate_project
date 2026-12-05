
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import topics, chat

app = FastAPI(
    title="Daily Debate API",
    description="AI 기반 실시간 익명 뉴스 토론 플랫폼",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# REST API
app.include_router(topics.router)

# WebSocket
app.include_router(chat.router)


@app.get("/")
def root():
    return {
        "status": "success",
        "message": "Debate server is running!"
    }
