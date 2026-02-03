from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.database import engine, Base
# IMPORTAMOS TODOS LOS ROUTERS
from app.routers import media, comments, communities, admin, users, auth

app = FastAPI(
    title="LEGION ANIME Multimedia Hub",
    description="API Completa v2.0 - Community & Admin Modules",
    version="2.0.0"
)

origins = [
    "http://localhost:5173", # Puerto por defecto de Vite (React)
    "http://localhost:3000", # Puerto alternativo
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    try:
        async with engine.begin() as conn:
            # ESTO CREARÁ LAS NUEVAS TABLAS AUTOMÁTICAMENTE
            await conn.run_sync(Base.metadata.create_all) 
        print("✅ Backend LEGION: Todos los sistemas operativos (Media, Chat, Comunidades, Admin)")
    except Exception as e:
        print(f"❌ Error DB: {e}")

# REGISTRO DE RUTAS
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Auth"])
app.include_router(media.router, prefix="/api/v1/media", tags=["Media"])
app.include_router(comments.router, prefix="/api/v1/comments", tags=["Comments"])
app.include_router(communities.router, prefix="/api/v1/communities", tags=["Communities"])
app.include_router(admin.router, prefix="/api/v1/admin", tags=["Admin & Music"])
app.include_router(users.router, prefix="/api/v1/users", tags=["Users & Search"])

@app.get("/")
async def root():
    return {"status": "LEGION SYSTEM: 200 OK"}

