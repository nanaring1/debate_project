
import asyncio
import logging

from app.websocket.manager import manager


logger = logging.getLogger(__name__)


async def debate_scheduler():

    print("토론 시간 관리 스케줄러 시작")

    while True:

        try:

            await manager.check_rooms()

        except asyncio.CancelledError:

            raise

        except Exception:

            logger.exception("스케줄러 실행 오류")

        await asyncio.sleep(1)
