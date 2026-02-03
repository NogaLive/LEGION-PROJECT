from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import or_
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Profile, MediaPost
from app.models.schemas import UserResponse, PostResponse

# --- Schema local para actualización de perfil ---
class UserUpdate(BaseModel):
    username: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None # Asegúrate de agregar 'bio' a tu modelo SQLAlchemy si lo deseas

router = APIRouter()

# 1. OBTENER MI PERFIL (Datos privados + Estadísticas)
@router.get("/me", response_model=UserResponse)
async def get_my_profile(
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    query = select(Profile).where(Profile.id == user_id)
    result = await db.execute(query)
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Perfil no encontrado")
    return profile

# 2. ACTUALIZAR PERFIL (Avatar, Username)
@router.put("/me", response_model=UserResponse)
async def update_profile(
    update_data: UserUpdate,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    query = select(Profile).where(Profile.id == user_id)
    result = await db.execute(query)
    profile = result.scalar_one_or_none()

    if update_data.username:
        # Validar que no exista otro con ese username
        existing = await db.execute(select(Profile).where(Profile.username == update_data.username))
        check = existing.scalar_one_or_none()
        if check and check.id != user_id:
            raise HTTPException(status_code=400, detail="El nombre de usuario ya está en uso")
        profile.username = update_data.username

    if update_data.avatar_url:
        profile.avatar_url = update_data.avatar_url
    
    # Si agregaste columna bio al modelo:
    # if update_data.bio: profile.bio = update_data.bio

    await db.commit()
    await db.refresh(profile)
    return profile

# 3. VER PERFIL PÚBLICO DE OTRO (Stalking mode)
@router.get("/{username}", response_model=UserResponse)
async def get_user_by_username(
    username: str,
    db: AsyncSession = Depends(get_db)
):
    query = select(Profile).where(Profile.username == username)
    result = await db.execute(query)
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return profile

# 4. OBTENER POSTS DE UN USUARIO ESPECÍFICO
@router.get("/{user_id}/posts", response_model=List[PostResponse])
async def get_user_posts(
    user_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    query = (
        select(MediaPost)
        .options(selectinload(MediaPost.owner)) # Cargar datos del dueño
        .where(MediaPost.user_id == user_id)
        .order_by(MediaPost.created_at.desc())
    )
    result = await db.execute(query)
    return result.scalars().all()

# 5. BUSCADOR GLOBAL (AHORA CON CANDADO 🔒)
@router.get("/search/{query_text}")
async def search_global(
    query_text: str,
    user_id: UUID = Depends(get_current_user_id), # <-- Bloqueo agregado
    db: AsyncSession = Depends(get_db)
):
    """
    Buscador exclusivo para usuarios logueados.
    """
    # Buscar Usuarios
    users_query = select(Profile).where(Profile.username.ilike(f"%{query_text}%")).limit(5)
    users_result = await db.execute(users_query)
    users = users_result.scalars().all()

    # Buscar Posts (por título o tag)
    # Nota: Para buscar en arrays (tags) en PostgreSQL se usa op specialized, 
    # pero para MVP usaremos ilike en título/descripción
    posts_query = (
        select(MediaPost)
        .options(selectinload(MediaPost.owner))
        .where(
            or_(
                MediaPost.title.ilike(f"%{query_text}%"),
                MediaPost.description.ilike(f"%{query_text}%")
            )
        )
        .limit(10)
    )
    posts_result = await db.execute(posts_query)
    posts = posts_result.scalars().all()

    return {
        "users": users,
        "posts": posts
    }