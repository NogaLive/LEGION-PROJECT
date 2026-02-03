import uuid
from sqlalchemy import Column, String, Boolean, ForeignKey, Integer, Text, TIMESTAMP
from sqlalchemy.orm import relationship, declarative_base
from sqlalchemy.dialects.postgresql import UUID, ARRAY
from sqlalchemy.sql import text

Base = declarative_base()

# 1. Tabla de Perfiles (Usuarios)
class Profile(Base):
    __tablename__ = "profiles"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    username = Column(String, unique=True, nullable=True)
    email = Column(String, nullable=True) 
    avatar_url = Column(String, nullable=True)
    role = Column(String, default="USER") 
    bio = Column(String, nullable=True) # Agregamos Bio por si acaso
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("now()"))

    # Relaciones
    posts = relationship("MediaPost", back_populates="owner")
    comments = relationship("Comment", back_populates="author")
    likes = relationship("Like", back_populates="user")
    memberships = relationship("CommunityMember", back_populates="user")
    sent_messages = relationship("CommunityMessage", back_populates="sender")

# 2. Tabla de Posts Multimedia
class MediaPost(Base):
    __tablename__ = "media_posts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"))
    
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    media_url = Column(String, nullable=False)
    media_type = Column(String, nullable=False)

    tags = Column(ARRAY(String), nullable=True, default=[]) 

    created_at = Column(TIMESTAMP(timezone=True), server_default=text("now()"))

    # Relaciones
    owner = relationship("Profile", back_populates="posts")
    comments = relationship("Comment", back_populates="post", cascade="all, delete")
    likes = relationship("Like", back_populates="post", cascade="all, delete")

# 3. Comentarios
class Comment(Base):
    __tablename__ = "comments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"))
    post_id = Column(UUID(as_uuid=True), ForeignKey("media_posts.id", ondelete="CASCADE"))
    content = Column(Text, nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("now()"))

    author = relationship("Profile", back_populates="comments")
    post = relationship("MediaPost", back_populates="comments")

# 4. Likes
class Like(Base):
    __tablename__ = "likes"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"))
    post_id = Column(UUID(as_uuid=True), ForeignKey("media_posts.id", ondelete="CASCADE"))
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("now()"))

    user = relationship("Profile", back_populates="likes")
    post = relationship("MediaPost", back_populates="likes")

# --- MÓDULO COMUNIDADES ---
class Community(Base):
    __tablename__ = "communities"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, unique=True, nullable=False)
    description = Column(String, nullable=True)
    cover_image = Column(String, nullable=True) # URL del banner
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("now()"))

    # Relaciones
    members = relationship("CommunityMember", back_populates="community", cascade="all, delete")
    messages = relationship("CommunityMessage", back_populates="community", cascade="all, delete")

class CommunityMember(Base):
    __tablename__ = "community_members"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    community_id = Column(UUID(as_uuid=True), ForeignKey("communities.id"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
    role = Column(String, default="MEMBER") # MEMBER | MODERATOR
    joined_at = Column(TIMESTAMP(timezone=True), server_default=text("now()"))

    community = relationship("Community", back_populates="members")
    user = relationship("Profile")

class CommunityMessage(Base):
    __tablename__ = "community_messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    community_id = Column(UUID(as_uuid=True), ForeignKey("communities.id"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
    content = Column(String, nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("now()"))

    community = relationship("Community", back_populates="messages")
    sender = relationship("Profile")

# --- MÓDULO ADMIN (Música y Carrusel) ---
class MusicTrack(Base):
    __tablename__ = "music_queue"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String, nullable=False)
    artist = Column(String, nullable=True)
    url = Column(String, nullable=False) 
    provider = Column(String, default="youtube") # 'youtube' | 'spotify' | 'soundcloud'
    duration = Column(Integer, nullable=True) # Duración en segundos (opcional)
    order = Column(Integer, default=0) # Para que el Admin defina el orden inicial
    is_active = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP(timezone=True), server_default=text("now()"))

class CarouselItem(Base):
    __tablename__ = "carousel_items"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String, nullable=False)
    image_url = Column(String, nullable=False)
    target_link = Column(String, nullable=True) # A dónde lleva el click
    order = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)