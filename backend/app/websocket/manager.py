
import asyncio
from collections import defaultdict
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import WebSocket


class ConnectionManager:

    def __init__(self):
        # 토론방별 WebSocket 연결
        self.active_connections = defaultdict(dict)

        # 토론방별 채팅 내역
        self.messages = defaultdict(list)

        # 토론방별 사용자 입장
        self.positions = defaultdict(dict)

        # 입장 변경 기록
        self.position_history = defaultdict(list)

        # 동시 요청 처리
        self.lock = asyncio.Lock()

    async def connect(self, room_id, websocket, user_id):
        await websocket.accept()

        async with self.lock:
            self.active_connections[room_id][websocket] = user_id
            await self.broadcast_state(room_id)

    async def disconnect(self, room_id, websocket):
        async with self.lock:
            self.active_connections[room_id].pop(websocket, None)
            await self.broadcast_state(room_id)

    def get_stats(self, room_id):
        stats = {
            "agree": 0,
            "disagree": 0,
            "neutral": 0
        }

        for position in self.positions[room_id].values():
            stats[position] += 1

        return stats

    async def broadcast_state(self, room_id):
        connections = self.active_connections[room_id]

        for websocket, user_id in list(connections.items()):
            data = {
                "type": "state",
                "messages": self.messages[room_id],
                "stats": self.get_stats(room_id),
                "online": len(set(connections.values())),
                "myPosition": self.positions[room_id].get(user_id)
            }

            try:
                await asyncio.wait_for(
                    websocket.send_json(data),
                    timeout=3
                )
            except Exception:
                connections.pop(websocket, None)

    async def add_message(
        self,
        room_id,
        user_id,
        nickname,
        content
    ):
        async with self.lock:
            position = self.positions[room_id].get(user_id)

            if position is None:
                return

            message = {
                "id": str(uuid4()),
                "userId": user_id,
                "nickname": nickname,
                "content": content,
                "position": position,
                "createdAt": datetime.now(
                    timezone.utc
                ).isoformat()
            }

            self.messages[room_id].append(message)

            # 최근 200개 메시지만 메모리에 보관
            self.messages[room_id] = \
                self.messages[room_id][-200:]

            await self.broadcast_state(room_id)

    async def update_position(
        self,
        room_id,
        user_id,
        position
    ):
        async with self.lock:
            old_position = self.positions[room_id].get(user_id)

            if old_position != position:
                self.positions[room_id][user_id] = position

                self.position_history[room_id].append({
                    "userId": user_id,
                    "oldPosition": old_position,
                    "newPosition": position,
                    "changedAt": datetime.now(
                        timezone.utc
                    ).isoformat()
                })

            await self.broadcast_state(room_id)


manager = ConnectionManager()
