from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, delete, desc, asc
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel 

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import MusicTrack, CarouselItem, Profile
from app.models.schemas import MusicTrackCreate, MusicTrackResponse

# --- SCHEMAS LOCALES PARA CARRUSEL ---
# (Si prefieres, muévelos a schemas.py, pero aquí funcionan bien para el módulo Admin)
class CarouselCreate(BaseModel):
    title: str
    image_url: str
    target_link: Optional[str] = None

class CarouselResponse(CarouselCreate):
    id: UUID
    is_active: bool
    order: int
    class Config:
        from_attributes = True

router = APIRouter()

# ==========================================
# 🎵 MÓDULO MÚSICA (GLOBAL RADIO)
# ==========================================

@router.get("/music/queue", response_model=List[MusicTrackResponse])
async def get_music_queue(db: AsyncSession = Depends(get_db)):
    """
    Obtiene la lista de reproducción global.
    Ordenada por el campo 'order' (prioridad) y luego por fecha.
    """
    query = (
        select(MusicTrack)
        .where(MusicTrack.is_active == True)
        .order_by(MusicTrack.order.asc(), MusicTrack.created_at.desc())
    )
    result = await db.execute(query)
    return result.scalars().all()

@router.post("/music/track", response_model=MusicTrackResponse, status_code=status.HTTP_201_CREATED)
async def add_music_track(
    track: MusicTrackCreate,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Agrega una canción a la cola global.
    Detecta automáticamente el proveedor (YouTube/Spotify) basado en la URL.
    """
    # 1. Verificar permisos de Admin (Descomentar para producción)
    # user = await db.execute(select(Profile).where(Profile.id == user_id))
    # if user.scalar_one().role != "ADMIN":
    #     raise HTTPException(status_code=403, detail="Solo Admins pueden gestionar la música")

    # 2. Lógica de Proveedor
    provider = "youtube"
    url_lower = track.url.lower()
    if "spotify" in url_lower:
        provider = "spotify"
    elif "soundcloud" in url_lower:
        provider = "soundcloud"
    elif "vimeo" in url_lower:
        provider = "vimeo"

    # 3. Calcular orden (poner al final de la cola)
    # Buscamos el número de orden más alto actual
    query_max = select(func.max(MusicTrack.order))
    result = await db.execute(query_max)
    max_order = result.scalar() or 0 # Si es None (tabla vacía), usa 0

    # 4. Crear Track
    new_track = MusicTrack(
        title=track.title,
        artist=track.artist,
        url=track.url,
        provider=provider,
        order=max_order + 1, # El siguiente turno
        added_by=user_id
    )

    db.add(new_track)
    await db.commit()
    await db.refresh(new_track)
    return new_track

@router.delete("/music/track/{track_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_music_track(
    track_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Elimina una canción de la cola.
    """
    # Verificar permisos aquí también...
    
    query = select(MusicTrack).where(MusicTrack.id == track_id)
    result = await db.execute(query)
    track = result.scalar_one_or_none()

    if not track:
        raise HTTPException(status_code=404, detail="Canción no encontrada")

    await db.delete(track)
    await db.commit()
    return None

# ==========================================
# 🖼️ MÓDULO CARRUSEL (LANDING PAGE)
# ==========================================

@router.get("/carousel", response_model=List[CarouselResponse])
async def get_carousel_items(db: AsyncSession = Depends(get_db)):
    """
    Obtiene los items activos para el slider de la Home.
    """
    query = (
        select(CarouselItem)
        .where(CarouselItem.is_active == True)
        .order_by(CarouselItem.order.asc())
    )
    result = await db.execute(query)
    return result.scalars().all()

@router.post("/carousel", response_model=CarouselResponse, status_code=status.HTTP_201_CREATED)
async def add_carousel_item(
    item: CarouselCreate,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    """
    Crea un nuevo banner para la portada.
    """
    # Calcular orden
    query_max = select(func.max(CarouselItem.order))
    result = await db.execute(query_max)
    max_order = result.scalar() or 0

    new_item = CarouselItem(
        title=item.title,
        image_url=item.image_url,
        target_link=item.target_link,
        order=max_order + 1
    )

    db.add(new_item)
    await db.commit()
    await db.refresh(new_item)
    return new_item

@router.delete("/carousel/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_carousel_item(
    item_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db)
):
    query = select(CarouselItem).where(CarouselItem.id == item_id)
    result = await db.execute(query)
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item no encontrado")

    await db.delete(item)
    await db.commit()
    return None 