from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv
from routers import risk, reports, alerts, resources, webhooks
from tasks.scheduler import start_scheduler
from contextlib import asynccontextmanager

load_dotenv()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup tasks
    # start_scheduler() # Migrated to WAT framework (tools/scheduler.py)
    yield
    # Shutdown tasks
    pass

app = FastAPI(title="JhariaShield AI API", version="1.0.0", lifespan=lifespan)

# CORS config
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Update for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(risk.router, prefix="/v1")
app.include_router(reports.router, prefix="/v1")
app.include_router(alerts.router, prefix="/v1")
app.include_router(resources.router, prefix="/v1")
app.include_router(webhooks.router, prefix="/v1")

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
