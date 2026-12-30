export type GamePhase =
  | 'menu'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'terminal'
  | 'document'
  | 'inventory'
  | 'gameover'
  | 'ending'
  | 'exited';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type ZoneId =
  | 'patient_room'
  | 'main_reception'
  | 'corridor_north'
  | 'corridor_south'
  | 'medical_exam'
  | 'research_lab'
  | 'security_control'
  | 'storage_room'
  | 'generator_room'
  | 'maintenance_tunnel'
  | 'experimental_chamber'
  | 'escape_area';

export type ObserverState =
  | 'PATROL'
  | 'INVESTIGATE'
  | 'HUNT'
  | 'SEARCH'
  | 'AMBUSH'
  | 'RETREAT';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ZoneDef {
  id: ZoneId;
  name: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  floorType: 'tile' | 'concrete' | 'grate' | 'lab' | 'carpet';
  ambientTint: string;
  patrolPoint: Vec2;
}

export interface DoorDef {
  id: string;
  label: string;
  x: number;
  z: number;
  orientation: 'h' | 'v'; // h = wall runs along X (door faces Z), v = wall runs along Z (door faces X)
  lockedBy?: string; // itemId or puzzle flag ('power_restored', 'lab_unlocked', 'exit_ready')
  initiallyOpen?: boolean;
  isExit?: boolean;
  zoneId: ZoneId;
  width?: number;
}

export interface LockerDef {
  id: string;
  label: string;
  x: number;
  z: number;
  facing: number; // yaw angle in radians that occupant faces outward
  zoneId: ZoneId;
  kind: 'locker' | 'cabinet';
}

export type ItemCategory = 'tool' | 'key' | 'keycard' | 'evidence' | 'consumable';

export interface WorldItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  x: number;
  y: number;
  z: number;
  zoneId: ZoneId;
  documentId?: string;
}

export type TerminalKind =
  | 'generator_breakers'
  | 'security_archive'
  | 'lab_keypad'
  | 'containment_core'
  | 'escape_override';

export interface TerminalDef {
  id: string;
  label: string;
  kind: TerminalKind;
  x: number;
  y: number;
  z: number;
  facing: number;
  zoneId: ZoneId;
  requiresFlag?: string;
}

export interface PropDef {
  id: string;
  kind:
    | 'bed'
    | 'desk'
    | 'table'
    | 'shelf'
    | 'crate'
    | 'generator'
    | 'monitor_bank'
    | 'server_rack'
    | 'specimen_pod'
    | 'containment_pod'
    | 'iv_stand'
    | 'wheelchair'
    | 'blood_decal'
    | 'broken_glass'
    | 'pipe_cluster'
    | 'camera'
    | 'vent'
    | 'chair'
    | 'elevator_frame';
  x: number;
  y?: number;
  z: number;
  rotY?: number;
  scale?: number;
  solid?: boolean;
  w?: number;
  d?: number;
  h?: number;
}

export interface LightDef {
  id: string;
  x: number;
  y: number;
  z: number;
  color: string;
  emergencyColor?: string;
  intensity: number;
  distance: number;
  flicker?: number; // 0-1
  requiresPower?: boolean;
  zoneId: ZoneId;
}

export interface WallRect {
  x: number; // center x
  z: number; // center z
  w: number; // width along X
  d: number; // depth along Z
  h?: number;
  kind?: 'wall' | 'glass' | 'pillar' | 'fence';
}

export interface AABB2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  id?: string;
  isDoor?: boolean;
  blocksSight?: boolean;
}

export interface EvidenceDoc {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  author: string;
  body: string[];
  codeHint?: string;
}

export interface MissionDef {
  id: string;
  number: number;
  title: string;
  objective: string;
  hint: string;
}

export interface EndingDef {
  id: 'purge' | 'witness' | 'incomplete' | 'assimilate';
  title: string;
  subtitle: string;
  summary: string;
  accent: string;
}

export interface ObserverMemory {
  lockerVisits: Record<string, number>;
  noiseHeatmap: Record<string, number>;
  routeUsage: Record<string, number>;
  totalSprints: number;
  totalFlashlightSpotted: number;
  totalDoorsOpened: number;
  encounters: number;
  escapes: number;
  lockerChecksPerformed: number;
  lastKnownPlayerPos: Vec2 | null;
  lastNoisePos: Vec2 | null;
  adaptationLevel: number; // 0..1
  footstepSensitivity: number; // multiplier 1..1.9
  lockerSuspicion: number; // 0..1
  ambushReadiness: number; // 0..1
}

export interface SoundEvent {
  x: number;
  z: number;
  radius: number;
  intensity: number; // 0..1
  kind: 'footstep_walk' | 'footstep_sprint' | 'door' | 'locker' | 'terminal' | 'object_drop' | 'power';
  zoneId: ZoneId;
  timestamp: number;
}

export interface ObserverTelemetry {
  state: ObserverState;
  position: Vec2;
  rotationY: number;
  distanceToPlayer: number;
  alertLevel: number; // 0..1
  targetZone: ZoneId;
  targetLockerId: string | null;
  adaptationLevel: number;
  footstepSensitivity: number;
  lockerSuspicion: number;
  ambushReadiness: number;
  encounters: number;
  lockerChecksPerformed: number;
  topLockerId: string | null;
  topRouteZone: ZoneId | null;
  recentLog: string;
  visible: boolean;
  isAttacking: boolean;
}

export interface InteractionPrompt {
  id: string;
  kind: 'door' | 'locker' | 'item' | 'terminal' | 'revive';
  label: string;
  sublabel?: string;
  locked?: boolean;
  keyHint?: string;
}

export interface SettingsState {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  mouseSensitivity: number;
  graphicsQuality: GraphicsQuality;
  invertY: boolean;
  showControlHints: boolean;
  pointerLockHintSeen: boolean;
}

export interface RemotePlayer {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  crouching: boolean;
  flashlightOn: boolean;
  health: number;
  downed: boolean;
  hidingLockerId: string | null;
  color: string;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  system?: boolean;
  timestamp: number;
}

export interface MultiplayerState {
  connected: boolean;
  serverAvailable: boolean | null;
  roomCode: string | null;
  playerId: string | null;
  playerName: string;
  isHost: boolean;
  inLobby: boolean;
  statusMessage: string | null;
  players: RemotePlayer[];
  chat: ChatMessage[];
}

export interface SavedGameSnapshot {
  version: number;
  timestamp: number;
  playerPos: Vec3;
  playerYaw: number;
  health: number;
  stamina: number;
  flashlightBattery: number;
  hasFlashlight: boolean;
  inventory: string[];
  collectedDocs: string[];
  openDoors: string[];
  unlockedDoors: string[];
  flags: Record<string, boolean>;
  missionIndex: number;
  elapsedTime: number;
  observerMemory: ObserverMemory;
  containmentChoice: 'none' | 'purge' | 'extract' | 'assimilate';
}
