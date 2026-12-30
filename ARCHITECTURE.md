# Architecture — DON'T LOOK BACK

## 1. Frontend (React + TypeScript + Vite + R3F + Zustand)
- **`src/data/facilityMap.ts`**: Single source of truth for the 44m × 40m interconnected Blackwood Institute layout (`WALLS`, `DOORS`, `LOCKERS`, `WORLD_ITEMS`, `TERMINALS`, `PROPS`, `LIGHTS`, `ZONES`). Wall segments are generated algorithmically with exact door cutouts to eliminate clipping or misaligned hitboxes.
- **`src/game/collision.ts`**: Deterministic circle-vs-AABB swept sliding collision solver and slab-method line-of-sight raycaster. Chosen over heavy WASM physics for zero-latency initialization, deterministic AI parity, and full Vitest compatibility.
- **`src/game/pathfinding.ts`**: 1m grid A* pathfinder with diagonal corner-clipping prevention and dynamic locked-door awareness.
- **`src/game/observerAI.ts`**: Pure TypeScript 6-state finite state machine (`PATROL`, `INVESTIGATE`, `HUNT`, `SEARCH`, `AMBUSH`, `RETREAT`) paired with `ObserverMemory` (`lockerVisits`, `noiseHeatmap`, `routeUsage`, `footstepSensitivity`, `lockerSuspicion`, `ambushReadiness`, `adaptationLevel`). Zero external LLM calls in the frame loop.
- **`src/game/textures.ts`**: Procedural `CanvasTexture` generator producing concrete, peeling paint, institutional tile, cleanroom lab tile, diamond-plate grate, carpet, ceiling acoustic tile, metal doors, blast doors, lockers, blood decals, broken glass, and hazard stripes.
- **`src/game/audioEngine.ts`**: Procedural Web Audio API synthesizer with HRTF 3D panning for monster footsteps and doors, ambient sub-bass drone, heartbeat scaling, dynamic chase pulse, whispers, distant screams, and independent Master/Music/SFX gain buses.
- **`src/game/horrorDirector.ts`**: Cooldown-gated psychological scare scheduler managing blackouts, whispers, fleeting shadow figures, and fear glitch intensity.
- **`src/store/gameStore.ts`**: Central Zustand store decoupling 3D rendering (`FacilityScene`, `ObserverMesh`, `PlayerController`) from React UI overlays (`MainMenu`, `HUD`, `TerminalModal`, `PauseAndEndScreens`).

## 2. Backend (`server/`)
- **`server/index.mjs`**: Express + Socket.IO server managing private 2–4 player rooms (`room:create`, `room:join`, `room:leave`), clamped transform sync (`player:state`), shared door/item state (`world:door`, `world:item`), teammate revive (`player:revive`), live text chat (`chat:send`), and REST endpoints (`/api/health`, `/api/runs`).
- **`server/db.sql` & `server/db.mjs`**: PostgreSQL schema (`players`, `game_runs`, `observer_profiles`) with an in-memory fallback adapter.

## 3. Optional AI Narrative Service (`ai_service/`)
- **`ai_service/main.py`**: FastAPI endpoint (`POST /api/observer/taunt`) generating contextual Observer dialogue lines from telemetry. Works completely offline without external API keys.

## 4. Next Scaling Milestones for Full Production Co-op
1. Move the `ObserverAI` tick loop from host client into `server/index.mjs` rooms so all clients receive strictly server-authoritative enemy positions and damage events.
2. Wire `pg` connection pooling inside `server/db.mjs` when `DATABASE_URL` is configured.
3. Add WebRTC proximity voice chat & optional LLM-backed terminal lore generation using `LLM_API_KEY`.
