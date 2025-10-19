from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from app.routers import users, habits, checkins
from app.routers import auth
from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.models.base import Base as ModelsBase
from app.models.user import User
from app.core import security

# Create database tables for both bases
Base.metadata.create_all(bind=engine)
ModelsBase.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.API_V1_STR,
)

# Seed default admin user on startup
@app.on_event("startup")
def seed_admin_user():
    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.username == "admin").first()
        if not admin:
            # Get password from settings, with a safe default
            password = "admin123"  # Hard-coded fallback
            
            # If settings has a password, use it but ensure it's not too long
            if hasattr(settings, 'FIRST_SUPERUSER_PASSWORD') and settings.FIRST_SUPERUSER_PASSWORD:
                password = str(settings.FIRST_SUPERUSER_PASSWORD)
            
            # BCrypt limit is 72 bytes
            if len(password.encode('utf-8')) > 72:
                password = password[:72]
                print(f"⚠️  Password truncated to 72 bytes")
            
            print(f"Creating admin with password length: {len(password)} chars")
            
            hashed = security.get_password_hash(password)
            
            admin = User(
                email="admin@example.com",
                username="admin",
                hashed_password=hashed,
                is_active=True,
            )
            db.add(admin)
            db.commit()
            print(f"✅ Admin user created successfully!")
            print(f"   Username: admin")
            print(f"   Password: {password}")
    except Exception as e:
        print(f"❌ Error creating admin user: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()

# Set up CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add development CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix=f"{settings.API_V1_STR}")
app.include_router(users.router, prefix=f"{settings.API_V1_STR}")
app.include_router(habits.router, prefix=f"{settings.API_V1_STR}")
app.include_router(checkins.router, prefix=f"{settings.API_V1_STR}")

@app.get("/")
def root():
    return {
        "message": "Welcome to Habit Hero API",
        "version": settings.API_V1_STR,
        "docs_url": "/docs",
    }

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)