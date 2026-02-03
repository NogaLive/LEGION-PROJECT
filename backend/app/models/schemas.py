from pydantic import BaseModel, ConfigDict
from typing import List, Optional, Literal
from datetime import datetime
from uuid import UUID
from pydantic import EmailStr

# --- Esquemas de Usuario ---

class UserBase(BaseModel):
    username: Optional[str] = None
    avatar_url: Optional[str] = None

class UserResponse(UserBase):
    id: UUID
    role: str
    
    model_config = ConfigDict(from_attributes=True)

# --- Esquemas de Posts ---

class PostCreate(BaseModel):
    title: str
    description: Optional[str] = None
    # CAMBIO CRÍTICO: Renombrado a media_url para coincidir con Frontend
    media_url: str 
    # Permitimos cualquier string para evitar validaciones estrictas por ahora
    media_type: str 
    
    tags: List[str] = []

class PostUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    tags: List[str] = []

class PostResponse(BaseModel):
    id: UUID
    title: Optional[str]
    description: Optional[str]
    
    # CAMBIO CRÍTICO: Coincidencia con base de datos y frontend
    media_url: str
    media_type: str
    
    tags: List[str]
    created_at: datetime
    
    owner: UserResponse
    likes_count: int = 0
    
    model_config = ConfigDict(from_attributes=True)

# --- Esquemas de Comentarios ---

class CommentCreate(BaseModel):
    content: str
    # Eliminamos post_id de aquí, ya que vendrá en la URL

class CommentResponse(BaseModel):
    id: UUID
    content: str
    created_at: datetime
    author: UserResponse

    model_config = ConfigDict(from_attributes=True)

# --- Esquemas de Comunidades ---
class CommunityCreate(BaseModel):
    name: str
    description: Optional[str] = None
    cover_image: Optional[str] = None

class CommunityResponse(CommunityCreate):
    id: UUID
    member_count: int = 0
    model_config = ConfigDict(from_attributes=True)

class CommunityMessageCreate(BaseModel):
    content: str

class CommunityMessageResponse(BaseModel):
    id: UUID
    content: str
    created_at: datetime
    sender: UserResponse
    model_config = ConfigDict(from_attributes=True)

# --- Esquemas Admin / Música ---
class MusicTrackCreate(BaseModel):
    title: str
    artist: str
    url: str

class MusicTrackResponse(MusicTrackCreate):
    id: UUID
    model_config = ConfigDict(from_attributes=True)

# --- Auth ---
class UserRegister(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class UserForgot(BaseModel):
    email: EmailStr

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str
    user: UserResponse

class UpdatePasswordSchema(BaseModel):
    new_password: str