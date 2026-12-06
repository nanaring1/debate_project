import asyncio
from collections import defaultdict
from starlette.concurrency import run_in_threadpool
from app.database import get_connection
from app.services.debate_time import get_now
from app.repositories import participant_repository as participants_db
from app.repositories import message_repository as messages_db


def load_schedule(topic_id):
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute("SELECT START_AT, END_AT FROM TOPICS WHERE TOPIC_ID=:tid", tid=topic_id)
        row = cur.fetchone()
        if row is None:
            raise ValueError("Unknown topic")
        # Oracle timestamps may be returned without tzinfo by the driver.
        # Fetch explicit offsets to preserve the stored instant.
        cur.execute("""SELECT TO_CHAR(START_AT,'YYYY-MM-DD HH24:MI:SS TZH:TZM'),
            TO_CHAR(END_AT,'YYYY-MM-DD HH24:MI:SS TZH:TZM') FROM TOPICS WHERE TOPIC_ID=:tid""", tid=topic_id)
        from datetime import datetime
        start, end = (datetime.strptime(v, '%Y-%m-%d %H:%M:%S %z') for v in cur.fetchone())
        now = get_now()
        return {'status': 'waiting' if now < start else 'closed' if now >= end else 'active',
                'startAt': start.isoformat(), 'endAt': end.isoformat(), 'serverTime': now.isoformat()}


class ConnectionManager:
    def __init__(self):
        self.active_connections = defaultdict(dict)
        self.messages = defaultdict(list)
        self.participants = defaultdict(dict)
        self.debate_info = {}
        self.lock = asyncio.Lock()

    async def refresh(self, room_id):
        topic_id = room_id[1]
        self.debate_info[room_id] = await run_in_threadpool(load_schedule, topic_id)
        self.participants[room_id] = await run_in_threadpool(participants_db.load_participants, topic_id)
        self.messages[room_id] = await run_in_threadpool(messages_db.load_messages, topic_id)

    async def connect(self, room_id, websocket, user_id, nickname):
        async with self.lock:
            await run_in_threadpool(participants_db.finalize_expired)
            await self.refresh(room_id)
            await websocket.accept()
            self.active_connections[room_id][websocket] = user_id
            await self.broadcast_state(room_id)

    async def disconnect(self, room_id, websocket):
        async with self.lock:
            connections = self.active_connections.get(room_id)
            if connections is None:
                return
            connections.pop(websocket, None)
            if connections:
                await self.broadcast_state(room_id)
            else:
                self.active_connections.pop(room_id, None)
                self.messages.pop(room_id, None)
                self.participants.pop(room_id, None)
                self.debate_info.pop(room_id, None)

    async def check_rooms(self):
        async with self.lock:
            await run_in_threadpool(participants_db.finalize_expired)
            for room_id in list(self.active_connections):
                old = self.debate_info[room_id]['status']
                info = await run_in_threadpool(load_schedule, room_id[1])
                if old != info['status'] or info['status'] == 'closed' and any(not p['isFinalized'] for p in self.participants[room_id].values()):
                    await self.refresh(room_id)
                    await self.broadcast_state(room_id)

    async def select_initial_position(self, room_id, user_id, position, db_id):
        if position not in ('agree', 'disagree'):
            return False
        async with self.lock:
            changed = await run_in_threadpool(participants_db.select_initial, room_id[1], db_id, position)
            await self.refresh(room_id)
            await self.broadcast_state(room_id)
            return changed

    async def select_final_position(self, room_id, user_id, position, db_id):
        if position not in ('agree', 'disagree'):
            return False
        async with self.lock:
            changed = await run_in_threadpool(participants_db.select_final, room_id[1], db_id, position)
            await run_in_threadpool(participants_db.finalize_expired)
            await self.refresh(room_id)
            await self.broadcast_state(room_id)
            return changed

    async def add_message(self, room_id, user_id, nickname, content, db_id):
        if not isinstance(content, str) or not 0 < len(content.strip()) <= 500:
            return False
        async with self.lock:
            changed = await run_in_threadpool(messages_db.save_message, room_id[1], db_id, content.strip())
            await self.refresh(room_id)
            await self.broadcast_state(room_id)
            return changed

    def get_stats(self, room_id):

        stats = {
            "agree": 0,
            "disagree": 0,
            "neutral": 0
        }

        for participant in self.participants[room_id].values():

            position = participant["initialPosition"]

            stats[position] += 1

        return stats


    # 토론 전후 결과 통계
    def get_results(self, room_id):

        results = {

            "totalParticipants": 0,

            "initialAgree": 0,
            "initialDisagree": 0,

            "finalAgree": 0,
            "finalDisagree": 0,

            "agreeToAgree": 0,
            "agreeToDisagree": 0,

            "disagreeToAgree": 0,
            "disagreeToDisagree": 0,

            "changed": 0,
            "unchanged": 0,

            "manualFinalized": 0,
            "autoFinalized": 0,

            "pending": 0,

            "changeRate": 0
        }

        for participant in self.participants[room_id].values():

            initial = participant["initialPosition"]

            final = participant["finalPosition"]

            results["totalParticipants"] += 1

            if initial == "agree":
                results["initialAgree"] += 1
            else:
                results["initialDisagree"] += 1

            if final is None:

                results["pending"] += 1

                continue

            if final == "agree":
                results["finalAgree"] += 1
            else:
                results["finalDisagree"] += 1

            if initial == "agree" and final == "agree":

                results["agreeToAgree"] += 1

            elif initial == "agree" and final == "disagree":

                results["agreeToDisagree"] += 1

            elif initial == "disagree" and final == "agree":

                results["disagreeToAgree"] += 1

            else:

                results["disagreeToDisagree"] += 1

            if initial != final:

                results["changed"] += 1

            else:

                results["unchanged"] += 1

            if participant["autoFinalized"]:

                results["autoFinalized"] += 1

            else:

                results["manualFinalized"] += 1

        finalized = (
            results["changed"] +
            results["unchanged"]
        )

        if finalized > 0:

            results["changeRate"] = round(
                results["changed"] / finalized * 100,
                2
            )

        return results


    async def broadcast_state(self, room_id):

        connections = self.active_connections[room_id]

        debate_date, _ = room_id

        debate_info = self.debate_info[room_id]

        stats = self.get_stats(room_id)

        for websocket, user_id in list(connections.items()):

            participant = self.participants[room_id].get(
                user_id
            )

            initial = None
            final = None
            is_finalized = False
            auto_finalized = False

            if participant:

                initial = participant["initialPosition"]

                final = participant["finalPosition"]

                is_finalized = participant["isFinalized"]

                auto_finalized = participant["autoFinalized"]

            can_chat = (
                debate_info["status"] == "active"
                and initial is not None
                and not is_finalized
            )

            data = {

                "type": "state",

                "messages": self.messages[room_id],

                "stats": stats,

                "online": len(set(connections.values())),

                # 기존 프론트엔드 호환
                "myPosition": initial,

                # 새롭게 추가된 정보
                "initialPosition": initial,

                "finalPosition": final,

                "isFinalized": is_finalized,

                "autoFinalized": auto_finalized,

                "canChat": can_chat,

                "debate": debate_info
            }

            try:

                await asyncio.wait_for(
                    websocket.send_json(data),
                    timeout=3
                )

            except Exception:

                connections.pop(websocket, None)


manager = ConnectionManager()
