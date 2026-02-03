import os
from fastapi import APIRouter, HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials # <-- IMPORTANTE
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from supabase import create_client, Client
from pydantic import EmailStr
from uuid import UUID

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Profile
from app.models.schemas import UserRegister, UserLogin, UserForgot, TokenResponse, UserResponse, UpdatePasswordSchema

router = APIRouter()
security = HTTPBearer() # Necesario para extraer el token crudo

# 1. Configurar Cliente Supabase
url: str = os.environ.get("SUPABASE_URL")
key: str = os.environ.get("SUPABASE_KEY")
supabase: Client = create_client(url, key)

# --- ENDPOINT 1: REGISTRO ---
@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(user_data: UserRegister, db: AsyncSession = Depends(get_db)):
    # A. Validar Username Único en nuestra DB
    query = select(Profile).where(Profile.username == user_data.username)
    result = await db.execute(query)
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="El nombre de usuario ya está en uso.")

    try:
        # B. Crear usuario en Supabase Auth
        supabase.auth.sign_up({
            "email": user_data.email,
            "password": user_data.password,
            "options": {
                "data": { "username": user_data.username }
            }
        })
        return {"message": "Usuario creado. Por favor verifica tu correo electrónico."}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# --- ENDPOINT 2: LOGIN ---
@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, db: AsyncSession = Depends(get_db)):
    # A. Buscar el Email usando el Username
    query = select(Profile).where(Profile.username == credentials.username)
    result = await db.execute(query)
    profile = result.scalar_one_or_none()

    if not profile or not profile.email:
        raise HTTPException(status_code=400, detail="Credenciales inválidas")
    
    try:
        # B. Autenticar con Supabase
        session = supabase.auth.sign_in_with_password({
            "email": profile.email,
            "password": credentials.password
        })

        return {
            "access_token": session.session.access_token,
            "refresh_token": session.session.refresh_token,
            "token_type": "bearer",
            "user": {
                "id": profile.id,
                "username": profile.username,
                "avatar_url": profile.avatar_url,
                "role": profile.role
            }
        }
    except Exception:
        raise HTTPException(status_code=400, detail="Contraseña incorrecta")

# --- ENDPOINT 3: FORGOT PASSWORD (Enviar Link) ---
@router.post("/forgot-password")
async def forgot_password(data: UserForgot):
    try:
        # Esto envía el link mágico al correo
        # Al hacer clic, el usuario será redirigido a tu frontend con un token válido en la URL
        supabase.auth.reset_password_for_email(data.email, {
            "redirect_to": "http://localhost:5173/reset-password" 
        })
        return {"message": "Si el correo existe, se han enviado las instrucciones."}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# --- ENDPOINT 4: ACTUALIZAR CONTRASEÑA (Para Logueados y Recuperación) ---
@router.post("/update-password")
async def update_password(
    data: UpdatePasswordSchema,
    # 1. Validamos que el usuario tenga un token válido (Logueado o Recuperación)
    user_id: UUID = Depends(get_current_user_id), 
    # 2. Obtenemos el token crudo para pasarlo a Supabase
    token_auth: HTTPAuthorizationCredentials = Depends(security) 
):
    """
    Cambia la contraseña del usuario actual.
    Funciona tanto si el usuario está en 'Modificar Perfil' como si vino de 'Olvidé Contraseña'.
    """
    try:
        # Usamos el token del usuario para autenticar la petición a Supabase
        access_token = token_auth.credentials
        
        # Le decimos a Supabase: "Con el permiso de este token, cambia la contraseña"
        supabase.auth.update_user(
            {"password": data.new_password},
            jwt=access_token # <-- CLAVE: Pasamos el token del usuario
        )
        
        return {"message": "Contraseña actualizada correctamente."}

    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error al actualizar contraseña: {str(e)}")

# --- ENDPOINT 5: LOGOUT ---
@router.post("/logout")
async def logout(user_id: UUID = Depends(get_current_user_id)):
    try:
        supabase.auth.sign_out()
        return {"message": "Sesión cerrada"}
    except:
        return {"message": "Sesión cerrada"}