from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload
from typing import List
from uuid import UUID

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Comment, MediaPost
from app.models.schemas import CommentCreate, CommentResponse

router = APIRouter()

# 1. OBTENER COMENTARIOS
@router.get("/{post_id}", response_model=List[CommentResponse])
async def get_comments(
    post_id: UUID,
    user_id: UUID = Depends(get_current_user_id), 
    db: AsyncSession = Depends(get_db)
):
    """
    Solo usuarios registrados pueden ver los comentarios.
    """
    query = (
        select(Comment)
        .options(joinedload(Comment.author))
        .where(Comment.post_id == post_id)
        .order_by(Comment.created_at.asc())
    )
    result = await db.execute(query)
    return result.scalars().all()

# 2. CREAR COMENTARIO (SOLUCIONADO EL ERROR 405)
@router.post("/{post_id}", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
async def create_comment(
    post_id: UUID,
    comment_data: CommentCreate,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    # Verificar si el post existe
    post = await db.get(MediaPost, post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post no encontrado")

    # Crear comentario
    new_comment = Comment(
        user_id=user_id,
        post_id=post_id, # Usamos el ID de la URL
        content=comment_data.content
    )
    db.add(new_comment)
    await db.commit()
    await db.refresh(new_comment)
    
    # Recargar con autor para devolver al frontend
    query = select(Comment).options(joinedload(Comment.author)).where(Comment.id == new_comment.id)
    result = await db.execute(query)
    return result.scalar_one()

# 3. BORRAR COMENTARIO
@router.delete("/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_comment(
    comment_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    query = select(Comment).where(Comment.id == comment_id)
    result = await db.execute(query)
    comment_obj = result.scalar_one_or_none()
    
    if not comment_obj:
        raise HTTPException(status_code=404, detail="Comentario no encontrado")
    
    if str(comment_obj.user_id) != str(user_id):
        print(f"DEBUG: Dueño del comentario: {comment_obj.user_id} vs Solicitante: {user_id}") # Log para debug
        raise HTTPException(status_code=403, detail="No puedes borrar este comentario")
    # -----------------------
        
    await db.delete(comment_obj)
    await db.commit()
    return None