
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.repositories.user_repository import (
    register_user,
    get_user_by_uuid
)


router = APIRouter(
    prefix="/api/users",
    tags=["Users"]
)


# 사용자 등록 요청 데이터
class UserRegister(BaseModel):

    userId: UUID
    nickname: str


# 사용자 등록
@router.post("/register")
def create_user(data: UserRegister):

    client_uuid = str(data.userId)

    nickname = data.nickname.strip()

    # 닉네임 길이 검사
    if not 2 <= len(nickname) <= 12:

        raise HTTPException(
            status_code=400,
            detail="닉네임은 2~12글자로 입력해주세요."
        )

    try:

        return register_user(
            client_uuid=client_uuid,
            nickname=nickname
        )

    except ValueError as error:

        raise HTTPException(
            status_code=409,
            detail=str(error)
        )


# 기존 사용자 조회
@router.get("/{client_uuid}")
def find_user(client_uuid: UUID):

    user = get_user_by_uuid(
        str(client_uuid)
    )

    if user is None:

        raise HTTPException(
            status_code=404,
            detail="등록되지 않은 사용자입니다."
        )

    return user
