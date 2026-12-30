# DON'T LOOK BACK — The AI That Hunts You

A playable 3D browser-based first-person survival horror game set inside the abandoned **Blackwood Institute**, featuring an adaptive 6-state hunting AI (**THE OBSERVER**), procedural 3D Web Audio synthesis, environmental puzzles, multiple endings, and a cooperative multiplayer backend.

## Key Features

- **Interconnected 3D Facility (12 Named Areas)**: Patient Room 09, Main Reception, Storage Room, South & North Corridors, Medical Examination, Research Laboratory (with glass sightlines), Maintenance Tunnel, Security Control Room, Secret Experimental Chamber, Generator Room, and Final Escape Area.
- **Procedural PBR Textures & Dynamic Lighting**: Generated `CanvasTexture` concrete walls, cracked tiles, diamond-plate grates, blood decals, broken glass, steel lockers, blast doors, flickering fluorescent tubes, emergency red lights, dust particles, and power restoration state shifts.
- **First-Person Controls**:
  - `WASD` Move · `Mouse` Look (Pointer Lock + Drag fallback) · `Q`/`E`/`Arrows` Turn fallback
  - `Shift` Sprint · `Ctrl`/`C` Crouch · `Space` Jump
  - `F` Flashlight toggle · `E` Interact / Open / Hide / Pick up / Revive
  - `I`/`Tab` Inventory & Evidence Archive · `H` Toggle Control Guide · `Esc`/`P` Pause & AI Telemetry
- **Adaptive AI — THE OBSERVER**:
  - Articulated 3D humanoid entity with procedural animations.
  - 6-state deterministic FSM: `PATROL`, `INVESTIGATE`, `HUNT`, `SEARCH`, `AMBUSH`, `RETREAT`.
  - Grid A* pathfinding across the facility with door traversal & sightline occlusion raycasting.
  - Real-time **ObserverMemory** (persisted in `localStorage`): tracks repeated locker usage, sprint noise heatmap, and corridor route habits to raise locker suspicion, footstep sensitivity, and ambush readiness.
- **Procedural 3D Horror Audio (Web Audio API)**: Zero copyrighted external audio files. Synthesizes ambient underground drone, wind/machinery hiss, HRTF-panned monster footsteps, proximity heartbeat, dynamic chase pulse, metallic doors, whispers, distant screams, power-on sweeps, and SFX with Master/Music/SFX volume controls.
- **Missions, Puzzles & 4 Endings**:
  1. Wake up, find flashlight, unlock Patient Room 09.
  2. Find Generator Key in Storage, solve **3-Breaker Sequence Puzzle (`B → A → C`)** to restore backup power.
  3. Find Security Keycard in Medical Exam, recover records in Security Control.
  4. Unlock Secret Experimental Chamber via **Lab Override Keypad (`0472`)**.
  5. Choose the Observer Core protocol (**Purge**, **Extract**, or **Synchronize**) and escape through the Final Escape Area for **4 distinct endings** (`THE SIGNAL DIES`, `WITNESS`, `UNANSWERED`, `SUBJECT 09`).
- **Co-op Multiplayer Server (Node.js + Express + Socket.IO)**: Real private room codes, shareable `?room=CODE` invite links, 2–4 synced teammates, in-game text chat, shared door/item states, and teammate revives. Optional PostgreSQL schema (`server/db.sql`).
- **Optional Python FastAPI Narrative Service (`ai_service/main.py`)**: Generates high-level psychological taunt lines offline (zero API keys required for gameplay).

## Local Development

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Game (Single-Player)
```bash
npm run dev
```
Open http://localhost:5173 in a modern desktop browser.

### 3. Run the Co-op Multiplayer Server (Optional)
In a separate terminal:
```bash
npm run server
```
Server listens on `http://localhost:3001` (`GET /api/health` for status).

### 4. Run the Optional AI Narrative Service
```bash
cd ai_service
pip install -r requirements.txt
uvicorn main:app --port 8000
```

## Testing & Build

```bash
npm test         # Run Vitest suite (facility, collision, A*, adaptive AI, progression, endings)
npm run typecheck
npm run build    # Production bundle in dist/
```

## Environment Variables

Copy `.env.example` to `.env` to configure:
- `VITE_SERVER_URL` — Socket.IO backend URL (default `http://localhost:3001`)
- `PORT` / `CORS_ORIGIN` — Backend server port & allowed origin
- `DATABASE_URL` — Optional PostgreSQL connection string
- `LLM_API_KEY` — Optional key for `ai_service` narrative flavor (never required for gameplay)

## Known Limitations

- The PostgreSQL adapter (`server/db.mjs`) currently provides the production schema (`server/db.sql`) and uses an in-memory repository fallback until a live Postgres driver pool is attached to `DATABASE_URL`.
- In multiplayer mode, the room host runs the authoritative local Observer simulation and syncs player/door/item states via Socket.IO; moving the Observer simulation loop itself fully server-side is documented as the next scaling milestone in `ARCHITECTURE.md`.
- Procedural geometry & textures prioritize fast load time, crisp lighting readability, and reliable 60fps browser performance over multi-hundred-MB photogrammetry assets.
