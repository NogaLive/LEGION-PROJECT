import os
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from supabase import create_client, Client

# Esquema de seguridad: Esto le dice a Swagger "Aquí se usa un Token Bearer"
security_scheme = HTTPBearer()

# Configuración de Supabase (Para validar el token)
url: str = os.environ.get("SUPABASE_URL")
key: str = os.environ.get("SUPABASE_KEY")
supabase: Client = create_client(url, key)

async def get_current_user_id(credentials: HTTPAuthorizationCredentials = Depends(security_scheme)):
    """
    Esta función hace de "Portero":
    1. Swagger muestra el candado gracias a `Depends(security_scheme)`.
    2. Recibe el Token JWT del header Authorization.
    3. Pregunta a Supabase si el token es válido.
    4. Si es válido, devuelve el ID del usuario (UUID).
    5. Si no, lanza error 401 y rechaza la petición.
    """
    token = credentials.credentials

    try:
        # Validamos el token preguntándole a Supabase quién es el dueño
        user = supabase.auth.get_user(token)
        
        if not user or not user.user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token inválido o expirado",
                headers={"WWW-Authenticate": "Bearer"},
            )
            
        # Devolvemos el ID real del usuario autenticado
        return user.user.id

    except Exception as e:
        # Si Supabase rechaza el token
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales de autenticación inválidas",
            headers={"WWW-Authenticate": "Bearer"},
        )