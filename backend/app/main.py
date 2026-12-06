
import asyncio

from contextlib import (
    asynccontextmanager,
    suppress
)

from fastapi import FastAPI

from fastapi.middleware.cors import CORSMiddleware

from app.routers import topics, chat, users, results

from app.services.scheduler import debate_scheduler


# 서버 시작 및 종료 관리
@asynccontextmanager
async def lifespan(app: FastAPI):

    # 서버 시작 시 스케줄러 실행
    scheduler_task = asyncio.create_task(
        debate_scheduler()
    )

    print("Daily Debate 서버 시작")

    try:

        yield

    finally:

        # 서버 종료 시 스케줄러 종료
        scheduler_task.cancel()

        with suppress(asyncio.CancelledError):

            await scheduler_task

        print("Daily Debate 서버 종료")


app = FastAPI(

    title="Daily Debate API",

    description="AI 기반 실시간 익명 뉴스 토론 플랫폼",

    version="1.0.0",

    lifespan=lifespan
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
app.include_router(users.router)
app.include_router(results.router)

# WebSocket
app.include_router(chat.router)


@app.get("/")
def root():

    return {

        "status": "success",

        "message": "Debate server is running!"
    }
