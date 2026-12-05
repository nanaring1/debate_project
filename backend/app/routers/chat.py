
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from uuid import UUID

from app.websocket.manager import manager
from app.routers.topics import topics

router = APIRouter(tags=["Chat"])


@router.websocket("/ws/{room_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    room_id: int,
    user_id: str,
    nickname: str
):
    # 존재하는 토론방인지 확인
    valid_rooms = {topic["id"] for topic in topics}

    if room_id not in valid_rooms:
        await websocket.close(code=1008)
        return

    # 허용된 프론트엔드인지 확인
    if websocket.headers.get("origin") != "http://localhost:5173":
        await websocket.close(code=1008)
        return

    # 사용자 ID 검증
    try:
        user_id = str(UUID(user_id))
    except ValueError:
        await websocket.close(code=1008)
        return

    nickname = nickname.strip()[:30]

    if not nickname:
        nickname = "익명토론자"

    await manager.connect(
        room_id,
        websocket,
        user_id
    )

    try:
        while True:

            # 클라이언트의 메시지 수신
            data = await websocket.receive_json()

            if not isinstance(data, dict):
                continue

            event_type = data.get("type")

            # 채팅 메시지
            if event_type == "message":

                content = data.get("content", "")

                if not isinstance(content, str):
                    continue

                content = content.strip()

                if not content or len(content) > 500:
                    continue

                await manager.add_message(
                    room_id,
                    user_id,
                    nickname,
                    content
                )

            # 찬성, 반대, 중립 변경
            elif event_type == "position":

                position = data.get("position")

                if position in (
                    "agree",
                    "disagree",
                    "neutral"
                ):
                    await manager.update_position(
                        room_id,
                        user_id,
                        position
                    )

    except WebSocketDisconnect:
        pass

    except ValueError:
        await websocket.close(code=1003)

    finally:
        await manager.disconnect(
            room_id,
            websocket
        )
