import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  DOORS,
  LOCKERS,
  PLAYER_SPAWN,
  PLAYER_SPAWN_YAW,
  TERMINALS,
  WORLD_ITEMS,
  getZoneAt,
} from '../data/facilityMap';
import { audioEngine } from '../game/audioEngine';
import { dist2D, getAllColliders, resolveCircleCollisions } from '../game/collision';
import { HorrorDirector } from '../game/horrorDirector';
import { networkClient } from '../game/networkClient';
import { ObserverAI } from '../game/observerAI';
import { saveObserverMemory } from '../game/storage';
import { useGameStore } from '../store/gameStore';
import { ObserverMesh } from './ObserverMesh';

const PLAYER_RADIUS = 0.36;
const STAND_HEIGHT = 1.65;
const CROUCH_HEIGHT = 1.02;

export function PlayerController() {
  const { camera, gl } = useThree();
  const keysRef = useRef<Set<string>>(new Set());
  const posRef = useRef({ x: PLAYER_SPAWN.x, y: STAND_HEIGHT, z: PLAYER_SPAWN.z });
  const velYRef = useRef(0);
  const groundedRef = useRef(true);
  const yawRef = useRef(PLAYER_SPAWN_YAW);
  const pitchRef = useRef(0);
  const stepTimerRef = useRef(0);
  const headBobRef = useRef(0);
  const draggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const flashLightRef = useRef<THREE.SpotLight>(null);
  const flashTargetRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const flashGlowRef = useRef<THREE.PointLight>(null);
  const observerRef = useRef<ObserverAI>(new ObserverAI(useGameStore.getState().initialObserverMemory));
  const horrorRef = useRef<HorrorDirector>(new HorrorDirector());
  const lastResetNonceRef = useRef(useGameStore.getState().observerResetNonce);
  const lastTeleportNonceRef = useRef(useGameStore.getState().playerTeleportNonce);
  const graceTimerRef = useRef(5.0);
  const mpSyncTimerRef = useRef(0);
  const memSaveTimerRef = useRef(0);

  const observerTelemetry = useGameStore((s) => s.observerTelemetry);
  const flashlightOn = useGameStore((s) => s.flashlightOn);
  const hasFlashlight = useGameStore((s) => s.hasFlashlight);
  const phase = useGameStore((s) => s.phase);

  // Add spotlight target to camera parent / scene once
  useEffect(() => {
    camera.parent?.add(flashTargetRef.current);
    const scene = gl.domElement.ownerDocument;
    void scene;
    return () => {
      camera.parent?.remove(flashTargetRef.current);
    };
  }, [camera, gl]);

  // Input listeners
  useEffect(() => {
    const dom = gl.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
        }
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const store = useGameStore.getState();

      // Global shortcuts
      if (code === 'Escape' || code === 'KeyP') {
        if (store.phase === 'playing') {
          document.exitPointerLock?.();
          store.setPhase('paused');
        } else if (store.phase === 'paused' || store.phase === 'terminal' || store.phase === 'document' || store.phase === 'inventory') {
          store.closeOverlay();
        }
        return;
      }

      if (code === 'KeyI' || code === 'Tab') {
        if (store.phase === 'playing') {
          document.exitPointerLock?.();
          store.setPhase('inventory');
        } else if (store.phase === 'inventory') {
          store.closeOverlay();
        }
        return;
      }

      if (code === 'KeyH' && store.phase === 'playing') {
        store.toggleControlGuide();
        return;
      }

      if (store.phase !== 'playing') return;

      audioEngine.unlock();
      keysRef.current.add(code);

      if (code === 'KeyF') {
        store.toggleFlashlight();
        if (store.hasFlashlight) {
          audioEngine.playFlashlightClick(!store.flashlightOn);
        }
      } else if (code === 'KeyE') {
        handleInteract();
      } else if (code === 'Space' && groundedRef.current && !store.hidingLockerId) {
        velYRef.current = 4.6;
        groundedRef.current = false;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onMouseMove = (e: MouseEvent) => {
      const store = useGameStore.getState();
      if (store.phase !== 'playing') return;
      const sens = 0.0022 * store.settings.mouseSensitivity;
      const invert = store.settings.invertY ? -1 : 1;

      if (document.pointerLockElement === dom) {
        yawRef.current -= e.movementX * sens;
        pitchRef.current = Math.max(-1.25, Math.min(1.25, pitchRef.current - e.movementY * sens * invert));
      } else if (draggingRef.current) {
        const dx = e.clientX - lastMouseRef.current.x;
        const dy = e.clientY - lastMouseRef.current.y;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
        yawRef.current -= dx * sens * 1.4;
        pitchRef.current = Math.max(-1.25, Math.min(1.25, pitchRef.current - dy * sens * 1.4 * invert));
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      const store = useGameStore.getState();
      if (store.phase !== 'playing') return;
      audioEngine.unlock();
      draggingRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      if (document.pointerLockElement !== dom && dom.requestPointerLock) {
        try {
          const maybePromise = dom.requestPointerLock() as unknown as Promise<void> | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {
              // Drag-to-look remains active gracefully
            });
          }
        } catch {
          // Ignore pointer lock rejections
        }
      }
    };

    const onMouseUp = () => {
      draggingRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [gl]);

  function findBestInteractable(): {
    kind: 'door' | 'locker' | 'item' | 'terminal' | 'revive';
    id: string;
    label: string;
    sublabel?: string;
    locked?: boolean;
    dist: number;
  } | null {
    const store = useGameStore.getState();
    const px = posRef.current.x;
    const pz = posRef.current.z;

    if (store.hidingLockerId) {
      const lk = LOCKERS.find((l) => l.id === store.hidingLockerId);
      return {
        kind: 'locker',
        id: store.hidingLockerId,
        label: `Exit ${lk?.label ?? 'Locker'}`,
        sublabel: 'Press [E]',
        dist: 0,
      };
    }

    let best: {
      kind: 'door' | 'locker' | 'item' | 'terminal' | 'revive';
      id: string;
      label: string;
      sublabel?: string;
      locked?: boolean;
      dist: number;
    } | null = null;

    const consider = (cand: NonNullable<typeof best>) => {
      if (!best || cand.dist < best.dist) {
        best = cand;
      }
    };

    // Revive downed teammate in co-op
    for (const rp of store.mp.players) {
      if (rp.id === store.mp.playerId || !rp.downed) continue;
      const d = dist2D({ x: px, z: pz }, { x: rp.x, z: rp.z });
      if (d < 2.6) {
        consider({ kind: 'revive', id: rp.id, label: `Revive ${rp.name}`, sublabel: 'Hold [E]', dist: d });
      }
    }

    // Items
    for (const item of WORLD_ITEMS) {
      if (store.collectedWorldItems.includes(item.id)) continue;
      const d = dist2D({ x: px, z: pz }, { x: item.x, z: item.z });
      if (d < 2.35) {
        consider({
          kind: 'item',
          id: item.id,
          label: `Pick up ${item.name}`,
          sublabel: item.category === 'evidence' ? 'Evidence Document' : item.category.toUpperCase(),
          dist: d,
        });
      }
    }

    // Terminals
    for (const term of TERMINALS) {
      const d = dist2D({ x: px, z: pz }, { x: term.x, z: term.z });
      if (d < 2.55) {
        const offline = Boolean(term.requiresFlag && !store.flags[term.requiresFlag]);
        consider({
          kind: 'terminal',
          id: term.id,
          label: term.label,
          sublabel: offline ? 'OFFLINE — Restore Power First' : 'Access Terminal',
          locked: offline,
          dist: d,
        });
      }
    }

    // Doors
    for (const door of DOORS) {
      const d = dist2D({ x: px, z: pz }, { x: door.x, z: door.z });
      if (d < 2.45) {
        const isOpen = store.openDoors.includes(door.id);
        const isUnlocked = store.unlockedDoors.includes(door.id);
        consider({
          kind: 'door',
          id: door.id,
          label: isOpen ? `Close ${door.label}` : isUnlocked ? `Open ${door.label}` : door.label,
          sublabel: !isUnlocked ? 'LOCKED' : undefined,
          locked: !isUnlocked,
          dist: d,
        });
      }
    }

    // Lockers / cabinets
    for (const lk of LOCKERS) {
      const d = dist2D({ x: px, z: pz }, { x: lk.x, z: lk.z });
      if (d < 2.15) {
        consider({
          kind: 'locker',
          id: lk.id,
          label: `Hide in ${lk.label}`,
          sublabel: 'Stealth Cover',
          dist: d,
        });
      }
    }

    return best;
  }

  function handleInteract() {
    const store = useGameStore.getState();
    const target = findBestInteractable();
    if (!target) return;

    if (target.kind === 'revive') {
      networkClient.emitRevive(target.id);
      store.pushNotification('Reviving teammate...', 'success');
      return;
    }

    if (target.kind === 'locker') {
      if (store.hidingLockerId) {
        const lk = LOCKERS.find((l) => l.id === store.hidingLockerId);
        if (lk) {
          posRef.current.x = lk.x + Math.sin(lk.facing) * 0.95;
          posRef.current.z = lk.z + Math.cos(lk.facing) * 0.95;
        }
        store.setHidingLocker(null);
        audioEngine.playDoor(true);
      } else {
        const lk = LOCKERS.find((l) => l.id === target.id);
        if (lk) {
          store.setHidingLocker(lk.id);
          yawRef.current = lk.facing;
          pitchRef.current = 0;
          audioEngine.playDoor(false);
        }
      }
      return;
    }

    if (target.kind === 'item') {
      const item = WORLD_ITEMS.find((i) => i.id === target.id);
      store.pickupItem(target.id);
      audioEngine.playPickup();
      if (store.mp.inLobby) {
        networkClient.emitPickupItem(target.id);
      }
      if (item?.documentId) {
        document.exitPointerLock?.();
        store.openDocument(item.documentId);
      }
      return;
    }

    if (target.kind === 'door') {
      const res = store.toggleDoor(target.id);
      const door = DOORS.find((d) => d.id === target.id);
      if (res.ok) {
        const nowOpen = useGameStore.getState().openDoors.includes(target.id);
        audioEngine.playDoor(nowOpen, door ? { x: door.x, z: door.z } : undefined);
        if (store.mp.inLobby) {
          networkClient.emitToggleDoor(target.id, nowOpen, res.unlocked);
        }
      } else {
        audioEngine.playLockedDoor();
      }
      return;
    }

    if (target.kind === 'terminal') {
      const term = TERMINALS.find((t) => t.id === target.id);
      if (!term) return;
      if (term.requiresFlag && !store.flags[term.requiresFlag]) {
        audioEngine.playLockedDoor();
        store.pushNotification('Terminal offline. Restore facility power in the Generator Room.', 'warning');
        return;
      }
      document.exitPointerLock?.();
      store.openTerminal(term);
    }
  }

  // Main real-time game loop
  useFrame(({ scene }, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    const store = useGameStore.getState();

    // Sync teleports / resets
    if (store.playerTeleportNonce !== lastTeleportNonceRef.current) {
      lastTeleportNonceRef.current = store.playerTeleportNonce;
      posRef.current = { x: store.playerPos.x, y: store.playerPos.y, z: store.playerPos.z };
      yawRef.current = store.playerYaw;
      pitchRef.current = 0;
      velYRef.current = 0;
      graceTimerRef.current = 5.0;
    }
    if (store.observerResetNonce !== lastResetNonceRef.current) {
      lastResetNonceRef.current = store.observerResetNonce;
      observerRef.current = new ObserverAI(store.initialObserverMemory);
      observerRef.current.reset(undefined, true);
      horrorRef.current.reset();
    }

    if (store.phase !== 'playing') {
      // Still position camera smoothly behind pauses/modals
      camera.position.set(posRef.current.x, posRef.current.y, posRef.current.z);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitchRef.current, yawRef.current, 0, 'YXZ'));
      camera.quaternion.copy(q);
      return;
    }

    graceTimerRef.current = Math.max(0, graceTimerRef.current - dt);
    store.tickTimers(dt);

    // Keyboard turn fallback (Q / Left / Right arrows)
    const keys = keysRef.current;
    if (keys.has('ArrowLeft') || keys.has('KeyQ')) yawRef.current += dt * 2.1;
    if (keys.has('ArrowRight')) yawRef.current -= dt * 2.1;

    // Movement vector
    const crouching = keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('KeyC');
    const wantsSprint = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && !crouching && store.stamina > 3;

    let forwardInput = 0;
    let rightInput = 0;
    if (!store.hidingLockerId) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) forwardInput += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) forwardInput -= 1;
      if (keys.has('KeyD')) rightInput += 1;
      if (keys.has('KeyA')) rightInput -= 1;
    }

    const moving = forwardInput !== 0 || rightInput !== 0;
    const sprinting = moving && wantsSprint;
    const speed = sprinting ? 5.25 : crouching ? 1.85 : 3.25;

    if (moving) {
      const len = Math.hypot(forwardInput, rightInput);
      const fn = forwardInput / len;
      const rn = rightInput / len;
      const sin = Math.sin(yawRef.current);
      const cos = Math.cos(yawRef.current);
      const dx = (-sin * fn + cos * rn) * speed * dt;
      const dz = (-cos * fn - sin * rn) * speed * dt;

      const colliders = getAllColliders(new Set(store.openDoors));
      const resolved = resolveCircleCollisions(
        posRef.current.x + dx,
        posRef.current.z + dz,
        PLAYER_RADIUS,
        colliders
      );
      posRef.current.x = resolved.x;
      posRef.current.z = resolved.z;

      headBobRef.current += dt * (sprinting ? 13.5 : crouching ? 6.0 : 9.0);
      stepTimerRef.current -= dt;
      if (stepTimerRef.current <= 0 && groundedRef.current) {
        stepTimerRef.current = sprinting ? 0.31 : crouching ? 0.62 : 0.45;
        audioEngine.playFootstep(sprinting, crouching);
        if (!crouching) {
          store.pushSoundEvent({
            x: posRef.current.x,
            z: posRef.current.z,
            radius: sprinting ? 16.5 : 6.5,
            intensity: sprinting ? 0.65 : 0.22,
            kind: sprinting ? 'footstep_sprint' : 'footstep_walk',
            zoneId: getZoneAt(posRef.current.x, posRef.current.z).id,
            timestamp: Date.now(),
          });
        }
      }
    }

    // Vertical physics (jump + smooth crouch lerp)
    const targetEye = store.hidingLockerId ? 1.52 : crouching ? CROUCH_HEIGHT : STAND_HEIGHT;
    if (!groundedRef.current || velYRef.current > 0) {
      velYRef.current -= 12.8 * dt;
      posRef.current.y += velYRef.current * dt;
      if (posRef.current.y <= targetEye) {
        posRef.current.y = targetEye;
        velYRef.current = 0;
        groundedRef.current = true;
      }
    } else {
      posRef.current.y += (targetEye - posRef.current.y) * Math.min(1, dt * 10);
    }

    // Update camera transform
    const bobOffset = moving && groundedRef.current ? Math.sin(headBobRef.current) * (sprinting ? 0.065 : 0.032) : 0;
    if (store.hidingLockerId) {
      const lk = LOCKERS.find((l) => l.id === store.hidingLockerId);
      if (lk) {
        camera.position.set(lk.x + Math.sin(lk.facing) * 0.28, 1.55, lk.z + Math.cos(lk.facing) * 0.28);
      }
    } else {
      camera.position.set(posRef.current.x, posRef.current.y + bobOffset, posRef.current.z);
    }
    const euler = new THREE.Euler(pitchRef.current, yawRef.current, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);

    // Update Flashlight SpotLight
    if (flashLightRef.current) {
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      flashLightRef.current.position.copy(camera.position).addScaledVector(forward, 0.2);
      const tgt = camera.position.clone().addScaledVector(forward, 10);
      flashTargetRef.current.position.copy(tgt);
      if (!flashTargetRef.current.parent) {
        scene.add(flashTargetRef.current);
      }
      flashLightRef.current.target = flashTargetRef.current;
      const batMult = store.flashlightBattery < 18 ? 0.6 + Math.sin(performance.now() * 0.03) * 0.3 : 1.0;
      flashLightRef.current.intensity = store.hasFlashlight && store.flashlightOn ? 78 * batMult : 0;
    }
    if (flashGlowRef.current) {
      flashGlowRef.current.position.copy(camera.position);
      flashGlowRef.current.intensity = store.hasFlashlight && store.flashlightOn ? 4.2 : 0.9;
    }

    // Push player transform into store
    store.setPlayerTransform(
      { x: posRef.current.x, y: posRef.current.y, z: posRef.current.z },
      yawRef.current,
      pitchRef.current,
      crouching,
      sprinting
    );

    // Update interaction prompt
    const interactable = findBestInteractable();
    store.setInteractionPrompt(
      interactable
        ? {
            id: interactable.id,
            kind: interactable.kind,
            label: interactable.label,
            sublabel: interactable.sublabel,
            locked: interactable.locked,
            keyHint: 'E',
          }
        : null
    );

    // --- UPDATE OBSERVER AI (local deterministic simulation) ---
    const isClientFollower = store.mp.inLobby && !store.mp.isHost;
    if (!isClientFollower) {
      const lockerEv = store.consumePendingLockerEvent();
      if (lockerEv) observerRef.current.recordLockerUse(lockerEv);

      const soundEvs = store.drainSoundEvents();
      for (const sev of soundEvs) {
        observerRef.current.recordSound(sev);
      }

      const aiRes = observerRef.current.update({
        dt,
        playerPos: { x: posRef.current.x, z: posRef.current.z },
        playerCrouching: crouching,
        playerSprinting: sprinting,
        playerFlashlightOn: store.hasFlashlight && store.flashlightOn,
        playerYaw: yawRef.current,
        playerHidingLockerId: store.hidingLockerId,
        playerZoneId: getZoneAt(posRef.current.x, posRef.current.z).id,
        playerAlive: store.health > 0,
        openDoorIds: new Set(store.openDoors),
        unlockedDoorIds: new Set(store.unlockedDoors),
        powerRestored: Boolean(store.flags.power_restored),
        graceActive: graceTimerRef.current > 0,
      });

      store.setObserverTelemetry(aiRes.telemetry);

      if (aiRes.openedDoorId) {
        store.toggleDoor(aiRes.openedDoorId);
        const door = DOORS.find((d) => d.id === aiRes.openedDoorId);
        audioEngine.playDoor(true, door ? { x: door.x, z: door.z } : undefined);
      }

      if (aiRes.soundCue === 'spot') {
        audioEngine.playStinger('spot');
        store.pushNotification('IT SEES YOU — RUN OR HIDE!', 'danger');
      } else if (aiRes.soundCue === 'ambush') {
        audioEngine.playStinger('ambush');
      } else if (aiRes.soundCue === 'step') {
        audioEngine.playMonsterStep(aiRes.telemetry.position);
      } else if (aiRes.soundCue === 'locker_check') {
        audioEngine.playDoor(true, aiRes.telemetry.position);
      }

      if (aiRes.didAttack) {
        audioEngine.playStinger('damage');
        store.applyDamage(
          aiRes.attackDamage,
          aiRes.pulledFromLocker ? 'THE OBSERVER learned your hiding spot!' : 'THE OBSERVER struck you!'
        );
      }

      memSaveTimerRef.current += dt;
      if (memSaveTimerRef.current > 10) {
        memSaveTimerRef.current = 0;
        saveObserverMemory(observerRef.current.memory);
      }
    }

    // --- HORROR DIRECTOR & 3D AUDIO ---
    const tel = useGameStore.getState().observerTelemetry;
    const hEv = horrorRef.current.update(
      dt,
      { x: posRef.current.x, z: posRef.current.z },
      yawRef.current,
      tel.state,
      tel.distanceToPlayer,
      tel.adaptationLevel
    );
    const fear = Math.max(
      tel.state === 'HUNT' ? 0.72 : 0,
      Math.max(0, 1 - tel.distanceToPlayer / 16) * 0.85
    );
    store.setHorrorFX({
      blackoutActive: hEv.blackoutTimer > 0,
      whisperText: hEv.whisperMessage,
      shadowPos: hEv.shadowPos,
      glitchIntensity: hEv.glitchIntensity,
      fearLevel: fear,
    });

    audioEngine.updateListenerAndTension(
      dt,
      { x: posRef.current.x, z: posRef.current.z },
      yawRef.current,
      tel.position,
      tel.state,
      fear,
      tel.distanceToPlayer
    );

    // Multiplayer sync tick (12 Hz)
    if (store.mp.inLobby) {
      mpSyncTimerRef.current += dt;
      if (mpSyncTimerRef.current >= 0.085) {
        mpSyncTimerRef.current = 0;
        networkClient.emitPlayerState({
          x: posRef.current.x,
          y: posRef.current.y,
          z: posRef.current.z,
          rotY: yawRef.current,
          crouching,
          flashlightOn: store.hasFlashlight && store.flashlightOn,
          health: store.health,
          downed: store.health <= 0,
          hidingLockerId: store.hidingLockerId,
        });
      }
    }
  });

  if (phase === 'menu' || phase === 'exited') return null;

  return (
    <>
      <spotLight
        ref={flashLightRef}
        color="#fff2d1"
        intensity={hasFlashlight && flashlightOn ? 78 : 0}
        distance={30}
        angle={0.5}
        penumbra={0.55}
        decay={1.15}
        castShadow={false}
      />
      <pointLight ref={flashGlowRef} color="#ffdca8" intensity={1.0} distance={5.2} decay={2} />
      <ObserverMesh
        position={observerTelemetry.position}
        rotationY={observerTelemetry.rotationY}
        state={observerTelemetry.state}
        visible={observerTelemetry.visible}
        isAttacking={observerTelemetry.isAttacking}
      />
    </>
  );
}
