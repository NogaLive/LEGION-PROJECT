from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload, selectinload
from sqlalchemy import delete
from typing import List
from uuid import UUID

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import MediaPost, Profile, Like
from app.models.schemas import PostCreate, PostResponse, PostUpdate
from app.services.hashtag_parser import extract_hashtags

router = APIRouter()

# --- 1. GET FEED (LECTURA) ---
@router.get("/", response_model=List[PostResponse])
async def get_feed(
    skip: int = 0, 
    limit: int = 10, 
    db: AsyncSession = Depends(get_db)
):
    try:
        query = (
            select(MediaPost)
            .options(
                joinedload(MediaPost.owner),
                selectinload(MediaPost.likes) 
            )
            .order_by(MediaPost.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        
        result = await db.execute(query)
        posts = result.scalars().all()
        
        for post in posts:
            post.likes_count = len(post.likes) 
            
        return posts
    except Exception as e:
        print(f"Error: {e}")
        raise HTTPException(status_code=500, detail="Error cargando feed")

# --- 2. CREATE POST (ESCRITURA) ---
@router.post("/", response_model=PostResponse, status_code=status.HTTP_201_CREATED)
async def create_post(
    post: PostCreate, 
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    # 1. Validar usuario
    user = await db.execute(select(Profile).where(Profile.id == user_id))
    if not user.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    # 2. Procesar Hashtags
    processed_tags = extract_hashtags(post.description or "")
    if post.tags: 
        processed_tags.extend(post.tags)
    
    # 3. Guardar (USANDO media_url AHORA)
    new_post = MediaPost(
        user_id=user_id,
        title=post.title,
        description=post.description,
        media_url=post.media_url, 
        media_type=post.media_type,
        tags=list(set(processed_tags))
    )
    
    db.add(new_post)
    await db.commit()
    await db.refresh(new_post)
    
    # 4. Recargar
    query = select(MediaPost).options(joinedload(MediaPost.owner)).where(MediaPost.id == new_post.id)
    result = await db.execute(query)
    final_post = result.scalar_one()
    final_post.likes_count = 0
    
    return final_post

# --- 3. EDITAR POST (PUT) ---
@router.put("/{post_id}", response_model=PostResponse)
async def update_post(
    post_id: UUID,
    update_data: PostUpdate,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    query = select(MediaPost).where(MediaPost.id == post_id)
    result = await db.execute(query)
    post = result.scalar_one_or_none()

    if not post:
        raise HTTPException(status_code=404, detail="Post no encontrado")

    if post.user_id != user_id:
        raise HTTPException(status_code=403, detail="No tienes permiso")

    if update_data.title is not None:
        post.title = update_data.title
    
    if update_data.description is not None:
        post.description = update_data.description
        extracted_tags = extract_hashtags(update_data.description)
        if update_data.tags:
            extracted_tags.extend(update_data.tags)
        post.tags = list(set(extracted_tags))
    
    await db.commit()
    await db.refresh(post)

    query = select(MediaPost).options(joinedload(MediaPost.owner)).where(MediaPost.id == post_id)
    result = await db.execute(query)
    return result.scalar_one()

# --- 4. DELETE POST ---
@router.delete("/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_post(
    post_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    query = select(MediaPost).where(MediaPost.id == post_id)
    result = await db.execute(query)
    post = result.scalar_one_or_none()
    
    if not post:
        raise HTTPException(status_code=404, detail="Post no encontrado")
        
    if post.user_id != user_id:
        raise HTTPException(status_code=403, detail="No tienes permiso")
        
    await db.delete(post)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

# --- 5. LIKE / UNLIKE (MEJORADO) ---
@router.post("/{post_id}/like", status_code=status.HTTP_200_OK) # Cambiado a 200
async def like_post(
    post_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    # Verificar si ya existe el like
    result = await db.execute(
        select(Like).where(Like.user_id == user_id, Like.post_id == post_id)
    )
    existing_like = result.scalar_one_or_none()

    if existing_like:
        # Si ya existe, lo borramos (DISLIKE)
        await db.delete(existing_like)
        await db.commit()
        # Devuelve liked=False para que el frontend sepa que se quitó
        return {"message": "Like removed", "liked": False}
    
    # Si no existe, lo creamos (LIKE)
    new_like = Like(user_id=user_id, post_id=post_id)
    db.add(new_like)
    await db.commit()
    
    # Devuelve liked=True para que el frontend sepa que se agregó
    return {"message": "Like added", "liked": True}