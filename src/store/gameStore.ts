import { create } from 'zustand';
import { DOORS, PLAYER_SPAWN, PLAYER_SPAWN_YAW, WORLD_ITEMS, getZoneAt } from '../data/facilityMap';
import { ENDINGS, EVIDENCE_DOCS, MISSIONS } from '../data/narrative';
import { createInitialMemory } from '../game/observerAI';
import {
  clearCheckpoint,
  loadCheckpoint,
  loadObserverMemory,
  loadSettings,
  saveCheckpoint,
  saveSettings,
} from '../game/storage';
import type {
  ChatMessage,
  EndingDef,
  GamePhase,
  InteractionPrompt,
  MultiplayerState,
  ObserverMemory,
  ObserverTelemetry,
  RemotePlayer,
  SavedGameSnapshot,
  SettingsState,
  SoundEvent,
  TerminalDef,
  Vec2,
  Vec3,
  ZoneId,
} from '../types/game';

export interface NotificationItem {
  id: number;
  text: string;
  tone: 'info' | 'warning' | 'danger' | 'success';
}

interface GameStoreState {
  phase: GamePhase;
  loadingProgress: number;
  elapsedTime: number;
  settings: SettingsState;

  // Player state
  playerPos: Vec3;
  playerYaw: number;
  playerPitch: number;
  health: number;
  maxHealth: number;
  stamina: number;
  crouching: boolean;
  sprinting: boolean;
  hasFlashlight: boolean;
  flashlightOn: boolean;
  flashlightBattery: number;
  hidingLockerId: string | null;
  currentZoneId: ZoneId;
  fearLevel: number;
  damageFlashNonce: number;

  // World progression
  inventory: string[];
  collectedDocs: string[];
  collectedWorldItems: string[];
  openDoors: string[];
  unlockedDoors: string[];
  flags: Record<string, boolean>;
  missionIndex: number;
  containmentChoice: 'none' | 'purge' | 'extract' | 'assimilate';
  endingId: EndingDef['id'] | null;
  escapeCountdown: number | null;

  // Active modals & HUD
  interactionPrompt: InteractionPrompt | null;
  activeTerminal: TerminalDef | null;
  activeDocId: string | null;
  showControlGuide: boolean;
  showTelemetryInPause: boolean;
  showSettingsInPause: boolean;
  notifications: NotificationItem[];

  // Horror FX
  blackoutActive: boolean;
  whisperText: string | null;
  shadowPos: Vec2 | null;
  glitchIntensity: number;

  // Observer AI state
  observerTelemetry: ObserverTelemetry;
  initialObserverMemory: ObserverMemory;
  pendingSoundEvents: SoundEvent[];
  pendingLockerEventId: string | null;
  observerResetNonce: number;
  playerTeleportNonce: number;

  // Multiplayer state
  mp: MultiplayerState;

  // Actions
  setPhase: (phase: GamePhase) => void;
  setLoadingProgress: (p: number) => void;
  updateSettings: (partial: Partial<SettingsState>) => void;
  startNewGame: (preserveMemory?: boolean) => void;
  continueSavedGame: () => boolean;
  restartCheckpoint: () => void;
  saveCurrentCheckpoint: (memory: ObserverMemory) => void;
  setPlayerTransform: (pos: Vec3, yaw: number, pitch: number, crouching: boolean, sprinting: boolean) => void;
  tickTimers: (dt: number) => void;
  toggleFlashlight: () => void;
  setHidingLocker: (lockerId: string | null) => void;
  toggleDoor: (doorId: string) => { ok: boolean; message?: string; unlocked?: boolean };
  pickupItem: (itemId: string) => void;
  useConsumable: (itemId: string) => void;
  openTerminal: (term: TerminalDef) => void;
  openDocument: (docId: string) => void;
  closeOverlay: () => void;
  setFlag: (flag: string, value: boolean) => void;
  completePowerRestore: () => void;
  completeSecurityArchive: () => void;
  completeLabUnlock: () => void;
  chooseContainment: (choice: 'purge' | 'extract' | 'assimilate') => void;
  triggerEscapeExtraction: () => void;
  applyDamage: (amount: number, reason?: string) => void;
  setInteractionPrompt: (prompt: InteractionPrompt | null) => void;
  toggleControlGuide: () => void;
  setObserverTelemetry: (telemetry: ObserverTelemetry) => void;
  pushSoundEvent: (ev: SoundEvent) => void;
  drainSoundEvents: () => SoundEvent[];
  consumePendingLockerEvent: () => string | null;
  setHorrorFX: (fx: { blackoutActive: boolean; whisperText: string | null; shadowPos: Vec2 | null; glitchIntensity: number; fearLevel: number }) => void;
  pushNotification: (text: string, tone?: NotificationItem['tone']) => void;
  dismissNotification: (id: number) => void;
  // Multiplayer actions
  updateMP: (partial: Partial<MultiplayerState>) => void;
  setRemotePlayers: (players: RemotePlayer[]) => void;
  addChatMessage: (msg: ChatMessage) => void;
  applyNetworkDoorState: (doorId: string, open: boolean, unlocked?: boolean) => void;
  applyNetworkItemPickup: (itemId: string) => void;
}

const initialOpenDoors = DOORS.filter((d) => d.initiallyOpen).map((d) => d.id);
const initialUnlockedDoors = DOORS.filter((d) => !d.lockedBy).map((d) => d.id);

let notifSeq = 1;

function makeInitialTelemetry(): ObserverTelemetry {
  return {
    state: 'PATROL',
    position: { x: 12, z: -10 },
    rotationY: 0,
    distanceToPlayer: 28,
    alertLevel: 0,
    targetZone: 'corridor_north',
    targetLockerId: null,
    adaptationLevel: 0.08,
    footstepSensitivity: 1.0,
    lockerSuspicion: 0.12,
    ambushReadiness: 0.15,
    encounters: 0,
    lockerChecksPerformed: 0,
    topLockerId: null,
    topRouteZone: null,
    recentLog: 'Standby.',
    visible: true,
    isAttacking: false,
  };
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  phase: 'menu',
  loadingProgress: 0,
  elapsedTime: 0,
  settings: loadSettings(),

  playerPos: { x: PLAYER_SPAWN.x, y: 1.65, z: PLAYER_SPAWN.z },
  playerYaw: PLAYER_SPAWN_YAW,
  playerPitch: 0,
  health: 100,
  maxHealth: 100,
  stamina: 100,
  crouching: false,
  sprinting: false,
  hasFlashlight: false,
  flashlightOn: false,
  flashlightBattery: 100,
  hidingLockerId: null,
  currentZoneId: 'patient_room',
  fearLevel: 0,
  damageFlashNonce: 0,

  inventory: [],
  collectedDocs: [],
  collectedWorldItems: [],
  openDoors: [...initialOpenDoors],
  unlockedDoors: [...initialUnlockedDoors],
  flags: {},
  missionIndex: 0,
  containmentChoice: 'none',
  endingId: null,
  escapeCountdown: null,

  interactionPrompt: null,
  activeTerminal: null,
  activeDocId: null,
  showControlGuide: true,
  showTelemetryInPause: false,
  showSettingsInPause: false,
  notifications: [],

  blackoutActive: false,
  whisperText: null,
  shadowPos: null,
  glitchIntensity: 0,

  observerTelemetry: makeInitialTelemetry(),
  initialObserverMemory: loadObserverMemory() ?? createInitialMemory(),
  pendingSoundEvents: [],
  pendingLockerEventId: null,
  observerResetNonce: 0,
  playerTeleportNonce: 0,

  mp: {
    connected: false,
    serverAvailable: null,
    roomCode: null,
    playerId: null,
    playerName: 'Subject_' + Math.floor(10 + Math.random() * 89),
    isHost: false,
    inLobby: false,
    statusMessage: null,
    players: [],
    chat: [],
  },

  setPhase: (phase) => set({ phase }),
  setLoadingProgress: (p) => set({ loadingProgress: p }),

  updateSettings: (partial) => {
    const next = { ...get().settings, ...partial };
    saveSettings(next);
    set({ settings: next });
  },

  startNewGame: (preserveMemory = true) => {
    const mem = preserveMemory ? loadObserverMemory() ?? createInitialMemory() : createInitialMemory();
    set((s) => ({
      phase: 'playing',
      elapsedTime: 0,
      playerPos: { x: PLAYER_SPAWN.x, y: 1.65, z: PLAYER_SPAWN.z },
      playerYaw: PLAYER_SPAWN_YAW,
      playerPitch: 0,
      health: 100,
      stamina: 100,
      crouching: false,
      sprinting: false,
      hasFlashlight: false,
      flashlightOn: false,
      flashlightBattery: 100,
      hidingLockerId: null,
      currentZoneId: 'patient_room',
      fearLevel: 0,
      inventory: [],
      collectedDocs: [],
      collectedWorldItems: [],
      openDoors: [...initialOpenDoors],
      unlockedDoors: [...initialUnlockedDoors],
      flags: {},
      missionIndex: 0,
      containmentChoice: 'none',
      endingId: null,
      escapeCountdown: null,
      activeTerminal: null,
      activeDocId: null,
      interactionPrompt: null,
      blackoutActive: false,
      whisperText: null,
      shadowPos: null,
      glitchIntensity: 0,
      initialObserverMemory: mem,
      observerTelemetry: makeInitialTelemetry(),
      pendingSoundEvents: [],
      pendingLockerEventId: null,
      observerResetNonce: s.observerResetNonce + 1,
      playerTeleportNonce: s.playerTeleportNonce + 1,
      notifications: [],
    }));
    get().pushNotification('MISSION 1: Find the flashlight and exit Patient Room 09.', 'info');
  },

  continueSavedGame: () => {
    const snap = loadCheckpoint();
    if (!snap) return false;
    set((s) => ({
      phase: 'playing',
      elapsedTime: snap.elapsedTime,
      playerPos: snap.playerPos,
      playerYaw: snap.playerYaw,
      playerPitch: 0,
      health: Math.max(40, snap.health),
      stamina: 100,
      hasFlashlight: snap.hasFlashlight,
      flashlightOn: snap.hasFlashlight,
      flashlightBattery: Math.max(25, snap.flashlightBattery),
      hidingLockerId: null,
      currentZoneId: getZoneAt(snap.playerPos.x, snap.playerPos.z).id,
      inventory: snap.inventory,
      collectedDocs: snap.collectedDocs,
      collectedWorldItems: WORLD_ITEMS.filter((w) => snap.inventory.includes(w.id) || (w.documentId && snap.collectedDocs.includes(w.documentId))).map((w) => w.id),
      openDoors: snap.openDoors,
      unlockedDoors: snap.unlockedDoors,
      flags: snap.flags,
      missionIndex: snap.missionIndex,
      containmentChoice: snap.containmentChoice,
      endingId: null,
      escapeCountdown: null,
      activeTerminal: null,
      activeDocId: null,
      initialObserverMemory: snap.observerMemory,
      observerResetNonce: s.observerResetNonce + 1,
      playerTeleportNonce: s.playerTeleportNonce + 1,
    }));
    get().pushNotification('Checkpoint restored. THE OBSERVER remembers your last run.', 'warning');
    return true;
  },

  restartCheckpoint: () => {
    if (!get().continueSavedGame()) {
      get().startNewGame(true);
    }
  },

  saveCurrentCheckpoint: (memory) => {
    const s = get();
    const snap: SavedGameSnapshot = {
      version: 1,
      timestamp: Date.now(),
      playerPos: s.playerPos,
      playerYaw: s.playerYaw,
      health: s.health,
      stamina: s.stamina,
      flashlightBattery: s.flashlightBattery,
      hasFlashlight: s.hasFlashlight,
      inventory: s.inventory,
      collectedDocs: s.collectedDocs,
      openDoors: s.openDoors,
      unlockedDoors: s.unlockedDoors,
      flags: s.flags,
      missionIndex: s.missionIndex,
      elapsedTime: s.elapsedTime,
      observerMemory: memory,
      containmentChoice: s.containmentChoice,
    };
    saveCheckpoint(snap);
  },

  setPlayerTransform: (pos, yaw, pitch, crouching, sprinting) => {
    const zone = getZoneAt(pos.x, pos.z).id;
    set({ playerPos: pos, playerYaw: yaw, playerPitch: pitch, crouching, sprinting, currentZoneId: zone });
  },

  tickTimers: (dt) => {
    const s = get();
    if (s.phase !== 'playing') return;
    let nextBattery = s.flashlightBattery;
    let nextFlashlightOn = s.flashlightOn;
    if (s.flashlightOn && s.hasFlashlight) {
      nextBattery = Math.max(0, s.flashlightBattery - dt * 0.42);
      if (nextBattery <= 0) {
        nextFlashlightOn = false;
        s.pushNotification('Flashlight battery depleted!', 'danger');
      }
    }
    let nextStamina = s.stamina;
    if (s.sprinting) {
      nextStamina = Math.max(0, s.stamina - dt * 20);
    } else {
      nextStamina = Math.min(100, s.stamina + dt * 13);
    }
    let nextCountdown = s.escapeCountdown;
    if (nextCountdown !== null && nextCountdown > 0) {
      nextCountdown = Math.max(0, nextCountdown - dt);
      if (nextCountdown <= 0) {
        s.triggerEscapeExtraction();
        return;
      }
    }
    set({
      elapsedTime: s.elapsedTime + dt,
      flashlightBattery: nextBattery,
      flashlightOn: nextFlashlightOn,
      stamina: nextStamina,
      escapeCountdown: nextCountdown,
    });
  },

  toggleFlashlight: () => {
    const s = get();
    if (!s.hasFlashlight) {
      s.pushNotification('You need to find a flashlight first.', 'warning');
      return;
    }
    if (!s.flashlightOn && s.flashlightBattery <= 0.5) {
      s.pushNotification('Battery dead. Find a spare battery pack.', 'danger');
      return;
    }
    set({ flashlightOn: !s.flashlightOn });
  },

  setHidingLocker: (lockerId) => {
    const prev = get().hidingLockerId;
    set({ hidingLockerId: lockerId });
    if (lockerId && lockerId !== prev) {
      set({ pendingLockerEventId: lockerId });
      get().pushSoundEvent({
        x: get().playerPos.x,
        z: get().playerPos.z,
        radius: 9,
        intensity: 0.4,
        kind: 'locker',
        zoneId: get().currentZoneId,
        timestamp: Date.now(),
      });
    }
  },

  toggleDoor: (doorId) => {
    const s = get();
    const door = DOORS.find((d) => d.id === doorId);
    if (!door) return { ok: false };

    let unlocked = s.unlockedDoors.includes(doorId);
    let newlyUnlocked = false;
    if (!unlocked && door.lockedBy) {
      const hasKey = s.inventory.includes(door.lockedBy) || Boolean(s.flags[door.lockedBy]);
      if (!hasKey) {
        const reqLabel =
          door.lockedBy === 'generator_key' ? 'Generator Room Key' :
          door.lockedBy === 'security_keycard' ? 'Security Access Card' :
          door.lockedBy === 'lab_unlocked' ? 'Research Lab Override Code' :
          door.lockedBy === 'exit_ready' ? 'Containment Core Authorization' :
          door.lockedBy;
        s.pushNotification(`Locked — requires ${reqLabel}.`, 'warning');
        return { ok: false, message: reqLabel };
      }
      unlocked = true;
      newlyUnlocked = true;
    }

    const isOpen = s.openDoors.includes(doorId);
    const nextOpen = isOpen ? s.openDoors.filter((id) => id !== doorId) : [...s.openDoors, doorId];
    const nextUnlocked = newlyUnlocked ? [...s.unlockedDoors, doorId] : s.unlockedDoors;

    let nextMission = s.missionIndex;
    if (doorId === 'door_patient' || doorId === 'door_patient_south') {
      if (nextMission === 0 && !isOpen) {
        nextMission = 1;
        s.pushNotification(`MISSION 2: ${MISSIONS[1].title} — ${MISSIONS[1].objective}`, 'info');
      }
    }

    set({
      openDoors: nextOpen,
      unlockedDoors: nextUnlocked,
      missionIndex: nextMission,
    });

    if (newlyUnlocked) {
      s.pushNotification(`Unlocked ${door.label}.`, 'success');
    }

    s.pushSoundEvent({
      x: door.x,
      z: door.z,
      radius: 13,
      intensity: 0.55,
      kind: 'door',
      zoneId: door.zoneId,
      timestamp: Date.now(),
    });

    return { ok: true, unlocked: newlyUnlocked };
  },

  pickupItem: (itemId) => {
    const s = get();
    const item = WORLD_ITEMS.find((i) => i.id === itemId);
    if (!item || s.collectedWorldItems.includes(itemId)) return;

    const nextCollected = [...s.collectedWorldItems, itemId];
    const nextInv = [...s.inventory];
    let nextDocs = [...s.collectedDocs];
    let hasFlashlight = s.hasFlashlight;
    let flashlightOn = s.flashlightOn;
    let flashlightBattery = s.flashlightBattery;
    let health = s.health;

    if (item.id === 'flashlight') {
      hasFlashlight = true;
      flashlightOn = true;
      nextInv.push('flashlight');
      s.pushNotification('Picked up Flashlight [F] to toggle light.', 'success');
    } else if (item.category === 'consumable') {
      if (item.id.startsWith('battery')) {
        flashlightBattery = Math.min(100, flashlightBattery + 55);
        s.pushNotification(`Battery recharged (${Math.round(flashlightBattery)}%).`, 'success');
      } else if (item.id.startsWith('medkit')) {
        health = Math.min(s.maxHealth, health + 45);
        s.pushNotification(`Medkit used (+45 Health).`, 'success');
      }
    } else if (item.category === 'evidence' && item.documentId) {
      if (!nextDocs.includes(item.documentId)) {
        nextDocs.push(item.documentId);
      }
      const doc = EVIDENCE_DOCS[item.documentId];
      if (doc) {
        s.pushNotification(`Evidence recovered: ${doc.title}`, 'info');
      }
    } else {
      nextInv.push(item.id);
      s.pushNotification(`Acquired ${item.name}.`, 'success');
    }

    set({
      collectedWorldItems: nextCollected,
      inventory: nextInv,
      collectedDocs: nextDocs,
      hasFlashlight,
      flashlightOn,
      flashlightBattery,
      health,
    });
  },

  useConsumable: (itemId) => {
    // Reserved for future stackable items
    void itemId;
  },

  openTerminal: (term) => set({ phase: 'terminal', activeTerminal: term }),
  openDocument: (docId) => set({ phase: 'document', activeDocId: docId }),
  closeOverlay: () => set({ phase: 'playing', activeTerminal: null, activeDocId: null, showSettingsInPause: false, showTelemetryInPause: false }),

  setFlag: (flag, value) => set((s) => ({ flags: { ...s.flags, [flag]: value } })),

  completePowerRestore: () => {
    const s = get();
    const nextFlags = { ...s.flags, power_restored: true };
    const nextMission = Math.max(s.missionIndex, 2);
    set({ flags: nextFlags, missionIndex: nextMission });
    s.pushNotification('Backup power restored! Security & Lab terminals are now online.', 'success');
    s.pushSoundEvent({
      x: 12,
      z: -16,
      radius: 36,
      intensity: 0.9,
      kind: 'power',
      zoneId: 'generator_room',
      timestamp: Date.now(),
    });
    s.saveCurrentCheckpoint({ ...s.initialObserverMemory, adaptationLevel: s.observerTelemetry.adaptationLevel });
  },

  completeSecurityArchive: () => {
    const s = get();
    const nextDocs = s.collectedDocs.includes('doc_security_records')
      ? s.collectedDocs
      : [...s.collectedDocs, 'doc_security_records'];
    const nextFlags = { ...s.flags, security_records_recovered: true };
    const nextMission = Math.max(s.missionIndex, 3);
    set({ collectedDocs: nextDocs, flags: nextFlags, missionIndex: nextMission });
    s.pushNotification('Experimental records downloaded. Override code confirmed: 0472.', 'success');
  },

  completeLabUnlock: () => {
    const s = get();
    const nextFlags = { ...s.flags, lab_unlocked: true };
    const nextUnlocked = s.unlockedDoors.includes('door_experimental')
      ? s.unlockedDoors
      : [...s.unlockedDoors, 'door_experimental'];
    const nextMission = Math.max(s.missionIndex, 4);
    set({ flags: nextFlags, unlockedDoors: nextUnlocked, missionIndex: nextMission });
    s.pushNotification('Secret Experimental Chamber unlocked! Proceed to the North Corridor.', 'success');
  },

  chooseContainment: (choice) => {
    const s = get();
    if (choice === 'assimilate') {
      clearCheckpoint();
      set({ containmentChoice: 'assimilate', endingId: 'assimilate', phase: 'ending', activeTerminal: null });
      return;
    }
    const nextFlags = { ...s.flags, exit_ready: true, containment_resolved: true };
    const nextUnlocked = s.unlockedDoors.includes('door_escape')
      ? s.unlockedDoors
      : [...s.unlockedDoors, 'door_escape'];
    set({
      containmentChoice: choice,
      flags: nextFlags,
      unlockedDoors: nextUnlocked,
      missionIndex: 5,
      phase: 'playing',
      activeTerminal: null,
    });
    s.pushNotification(
      choice === 'purge'
        ? 'PURGE ARMED! Sprint to the Final Escape Area south of Reception!'
        : 'DATA EXTRACTED! Reach the Final Escape Area south of Reception!',
      'danger'
    );
  },

  triggerEscapeExtraction: () => {
    const s = get();
    let endingId: EndingDef['id'] = 'incomplete';
    if (s.containmentChoice === 'purge') {
      endingId = 'purge';
    } else if (s.collectedDocs.length >= 4) {
      endingId = 'witness';
    } else {
      endingId = 'incomplete';
    }
    clearCheckpoint();
    set({ endingId, phase: 'ending', activeTerminal: null, escapeCountdown: null });
    void ENDINGS[endingId];
  },

  applyDamage: (amount, reason) => {
    const s = get();
    if (s.phase !== 'playing') return;
    const nextHp = Math.max(0, s.health - amount);
    set({
      health: nextHp,
      damageFlashNonce: s.damageFlashNonce + 1,
      hidingLockerId: null,
    });
    if (reason) s.pushNotification(reason, 'danger');
    if (nextHp <= 0) {
      set({ phase: 'gameover', activeTerminal: null, activeDocId: null });
    }
  },

  setInteractionPrompt: (prompt) => {
    const cur = get().interactionPrompt;
    if (cur?.id === prompt?.id && cur?.label === prompt?.label && cur?.locked === prompt?.locked) return;
    set({ interactionPrompt: prompt });
  },

  toggleControlGuide: () => set((s) => ({ showControlGuide: !s.showControlGuide })),

  setObserverTelemetry: (telemetry) => set({ observerTelemetry: telemetry }),

  pushSoundEvent: (ev) => {
    set((s) => ({
      pendingSoundEvents: s.pendingSoundEvents.length > 20 ? [...s.pendingSoundEvents.slice(-15), ev] : [...s.pendingSoundEvents, ev],
    }));
  },

  drainSoundEvents: () => {
    const evs = get().pendingSoundEvents;
    if (evs.length > 0) set({ pendingSoundEvents: [] });
    return evs;
  },

  consumePendingLockerEvent: () => {
    const id = get().pendingLockerEventId;
    if (id) set({ pendingLockerEventId: null });
    return id;
  },

  setHorrorFX: (fx) => set(fx),

  pushNotification: (text, tone = 'info') => {
    const id = notifSeq++;
    set((s) => ({
      notifications: [...s.notifications.slice(-3), { id, text, tone }],
    }));
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        get().dismissNotification(id);
      }, 4800);
    }
  },

  dismissNotification: (id) => {
    set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) }));
  },

  updateMP: (partial) => set((s) => ({ mp: { ...s.mp, ...partial } })),
  setRemotePlayers: (players) => set((s) => ({ mp: { ...s.mp, players } })),
  addChatMessage: (msg) =>
    set((s) => ({
      mp: { ...s.mp, chat: [...s.mp.chat.slice(-40), msg] },
    })),

  applyNetworkDoorState: (doorId, open, unlocked) => {
    set((s) => {
      const nextOpen = open
        ? s.openDoors.includes(doorId) ? s.openDoors : [...s.openDoors, doorId]
        : s.openDoors.filter((id) => id !== doorId);
      const nextUnlocked =
        unlocked && !s.unlockedDoors.includes(doorId) ? [...s.unlockedDoors, doorId] : s.unlockedDoors;
      return { openDoors: nextOpen, unlockedDoors: nextUnlocked };
    });
  },

  applyNetworkItemPickup: (itemId) => {
    set((s) => ({
      collectedWorldItems: s.collectedWorldItems.includes(itemId)
        ? s.collectedWorldItems
        : [...s.collectedWorldItems, itemId],
    }));
  },
}));
