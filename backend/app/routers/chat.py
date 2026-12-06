from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from starlette.concurrency import run_in_threadpool
from uuid import UUID
import logging
from app.websocket.manager import manager
from app.repositories.user_repository import get_user_by_uuid
from app.services.topic_store import get_valid_room_ids
from app.services.debate_time import get_now

router = APIRouter(tags=['Chat'])
logger = logging.getLogger(__name__)

@router.websocket('/ws/{room_id}')
async def websocket_endpoint(websocket: WebSocket, room_id: int, user_id: str, nickname: str):
    if websocket.headers.get('origin') != 'http://localhost:5173':
        await websocket.close(code=1008)
        return
    try:
        user_id = str(UUID(user_id))
    except ValueError:
        await websocket.close(code=1008)
        return
    try:
        user = await run_in_threadpool(get_user_by_uuid, user_id)
        valid_rooms = await run_in_threadpool(get_valid_room_ids)
    except Exception:
        logger.exception('DB lookup failed')
        await websocket.close(code=1011)
        return
    if not user or room_id not in valid_rooms or nickname.strip() != user['nickname']:
        await websocket.close(code=1008)
        return
    room_key = (get_now().date(), room_id)
    try:
        await manager.connect(room_key, websocket, user_id, user['nickname'])
        while True:
            data = await websocket.receive_json()
            if not isinstance(data, dict):
                continue
            event = data.get('type')
            position = data.get('position')
            if event == 'message':
                content = data.get('content')
                if isinstance(content, str) and 0 < len(content.strip()) <= 500:
                    await manager.add_message(room_key, user_id, user['nickname'], content.strip(), user['id'])
            elif event in ('initial_position', 'position') and position in ('agree', 'disagree'):
                await manager.select_initial_position(room_key, user_id, position, user['id'])
            elif event == 'final_position' and position in ('agree', 'disagree'):
                await manager.select_final_position(room_key, user_id, position, user['id'])
    except WebSocketDisconnect:
        pass
    except ValueError:
        await websocket.close(code=1003)
    except Exception:
        logger.exception('WebSocket failure')
        await websocket.close(code=1011)
    finally:
        await manager.disconnect(room_key, websocket)
