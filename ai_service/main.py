"""Optional FastAPI narrative service for THE OBSERVER psychological dialogue.

Real-time movement, perception, and pathfinding run deterministically on the client/game server.
This optional service generates high-level creepy terminal logs and whisper lines.
Works completely offline with zero API keys required.
"""

import os
from typing import Optional
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="THE OBSERVER Narrative Service", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class TauntRequest(BaseModel):
    zone: str
    state: str = "PATROL"
    top_locker: Optional[str] = None
    total_sprints: int = 0
    adaptation_level: float = 0.1


@app.get("/health")
def health():
    return {
        "ok": True,
        "service": "observer-narrative",
        "llm_configured": bool(os.getenv("LLM_API_KEY")),
    }


@app.post("/api/observer/taunt")
def generate_taunt(req: TauntRequest):
    if req.top_locker:
        line = f"You have hidden inside {req.top_locker} before. I remember the hinges."
    elif req.total_sprints >= 8:
        line = f"Running through {req.zone.replace('_', ' ')} only makes your heartbeat louder."
    elif req.state == "AMBUSH":
        line = "You take the same corridor every time. Look ahead."
    elif req.adaptation_level > 0.6:
        line = "Subject 09 behavioral model stabilized. Escape probability declining."
    else:
        line = f"Optical sweep active in {req.zone.replace('_', ' ')}. Don't look back."

    return {
        "line": line,
        "source": "deterministic-template",
    }
