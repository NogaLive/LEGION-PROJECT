from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload, selectinload
from uuid import UUID
from typing import List

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Community, CommunityMember, CommunityMessage, Profile
from app.models.schemas import CommunityCreate, CommunityResponse, CommunityMessageCreate, CommunityMessageResponse

router = APIRouter()

# 1. LISTAR COMUNIDADES (AHORA CON CANDADO 🔒)
@router.get("/", response_model=List[CommunityResponse])
async def list_communities(
    user_id: UUID = Depends(get_current_user_id), # <-- Bloqueo agregado
    db: AsyncSession = Depends(get_db)
):
    """
    Solo usuarios logueados pueden ver qué comunidades existen.
    """
    query = select(Community).options(selectinload(Community.members))
    result = await db.execute(query)
    communities = result.scalars().all()
    
    for comm in communities:
        comm.member_count = len(comm.members)
        
    return communities

# 2. CREAR COMUNIDAD
@router.post("/", response_model=CommunityResponse)
async def create_community(
    comm: CommunityCreate,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    # Verificar nombre duplicado
    existing = await db.execute(select(Community).where(Community.name == comm.name))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Ya existe una comunidad con ese nombre")

    new_comm = Community(name=comm.name, description=comm.description, cover_image=comm.cover_image)
    db.add(new_comm)
    await db.commit()
    await db.refresh(new_comm)

    # El creador se une automáticamente como ADMIN (o primer miembro)
    member = CommunityMember(community_id=new_comm.id, user_id=user_id, role="ADMIN")
    db.add(member)
    await db.commit()
    
    new_comm.member_count = 1
    return new_comm

# 3. UNIRSE A COMUNIDAD
@router.post("/{community_id}/join")
async def join_community(
    community_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    # Verificar si ya es miembro
    query = select(CommunityMember).where(
        CommunityMember.community_id == community_id,
        CommunityMember.user_id == user_id
    )
    result = await db.execute(query)
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Ya eres miembro")

    new_member = CommunityMember(community_id=community_id, user_id=user_id)
    db.add(new_member)
    await db.commit()
    return {"message": "Bienvenido a la comunidad"}

# 4. ENVIAR MENSAJE (CHAT)
@router.post("/{community_id}/messages", response_model=CommunityMessageResponse)
async def send_message(
    community_id: UUID,
    msg: CommunityMessageCreate,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    # Verificar membresía
    member_check = await db.execute(select(CommunityMember).where(
        CommunityMember.community_id == community_id,
        CommunityMember.user_id == user_id
    ))
    if not member_check.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Debes unirte a la comunidad para hablar")

    new_msg = CommunityMessage(
        community_id=community_id,
        user_id=user_id,
        content=msg.content
    )
    db.add(new_msg)
    await db.commit()
    await db.refresh(new_msg)

    # Cargar datos del sender
    query = select(CommunityMessage).options(joinedload(CommunityMessage.sender)).where(CommunityMessage.id == new_msg.id)
    result = await db.execute(query)
    return result.scalar_one()

# 5. LEER MENSAJES / CHAT (AHORA CON CANDADO 🔒)
@router.get("/{community_id}/messages", response_model=List[CommunityMessageResponse])
async def get_messages(
    community_id: UUID, 
    limit: int = 50,
    user_id: UUID = Depends(get_current_user_id), # <-- Bloqueo agregado
    db: AsyncSession = Depends(get_db)
):
    """
    El historial del chat es privado para usuarios registrados.
    """
    query = (
        select(CommunityMessage)
        .options(joinedload(CommunityMessage.sender))
        .where(CommunityMessage.community_id == community_id)
        .order_by(CommunityMessage.created_at.desc())
        .limit(limit)
    )
    result = await db.execute(query)
    msgs = result.scalars().all()
    return list(reversed(msgs))