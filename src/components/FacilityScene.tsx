import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  DOORS,
  LIGHTS,
  LOCKERS,
  MAP_BOUNDS,
  PROPS,
  TERMINALS,
  WALLS,
  WORLD_ITEMS,
  ZONES,
} from '../data/facilityMap';
import { getFacilityTextures } from '../game/textures';
import { useGameStore } from '../store/gameStore';
import type { DoorDef, LightDef, PropDef, WorldItemDef } from '../types/game';

function DoorMesh({
  door,
  isOpen,
  isUnlocked,
}: {
  door: DoorDef;
  isOpen: boolean;
  isUnlocked: boolean;
}) {
  const hingeRef = useRef<THREE.Group>(null);
  const tex = getFacilityTextures();
  const width = door.width ?? 1.9;
  const openAngle = useRef(isOpen ? 1.48 : 0);

  useFrame((_, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    const target = isOpen ? 1.48 : 0;
    openAngle.current += (target - openAngle.current) * Math.min(1, dt * 6.5);
    if (hingeRef.current) {
      hingeRef.current.rotation.y = openAngle.current;
    }
  });

  const baseRot = door.orientation === 'v' ? Math.PI / 2 : 0;
  const isBlast = Boolean(door.lockedBy || door.isExit);
  const statusColor = !isUnlocked ? '#ef4444' : door.isExit ? '#22c55e' : '#38bdf8';

  return (
    <group position={[door.x, 0, door.z]} rotation={[0, baseRot, 0]}>
      {/* Door frame header & jambs */}
      <mesh position={[0, 2.75, 0]}>
        <boxGeometry args={[width + 0.14, 1.3, 0.36]} />
        <meshStandardMaterial map={tex.wallConcrete} color="#585d61" roughness={0.9} />
      </mesh>
      <mesh position={[-width / 2 - 0.06, 1.15, 0]}>
        <boxGeometry args={[0.14, 2.3, 0.4]} />
        <meshStandardMaterial color="#1f2326" metalness={0.7} roughness={0.45} />
      </mesh>
      <mesh position={[width / 2 + 0.06, 1.15, 0]}>
        <boxGeometry args={[0.14, 2.3, 0.4]} />
        <meshStandardMaterial color="#1f2326" metalness={0.7} roughness={0.45} />
      </mesh>

      {/* Status LED Strip above door (both sides) */}
      <mesh position={[0, 2.32, 0.2]}>
        <boxGeometry args={[0.6, 0.07, 0.04]} />
        <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={2.6} />
      </mesh>
      <mesh position={[0, 2.32, -0.2]}>
        <boxGeometry args={[0.6, 0.07, 0.04]} />
        <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={2.6} />
      </mesh>

      {/* Hinged door leaf */}
      <group ref={hingeRef} position={[-width / 2, 0, 0]}>
        <mesh position={[width / 2, 1.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[width - 0.04, 2.16, 0.12]} />
          <meshStandardMaterial
            map={isBlast ? tex.doorBlast : tex.doorMetal}
            color={isBlast ? '#7c7d82' : '#8d969c'}
            metalness={0.62}
            roughness={0.48}
          />
        </mesh>
      </group>
    </group>
  );
}

function FacilityLight({
  light,
  powerRestored,
  blackoutActive,
  shadowsEnabled,
}: {
  light: LightDef;
  powerRestored: boolean;
  blackoutActive: boolean;
  shadowsEnabled: boolean;
}) {
  const lightRef = useRef<THREE.PointLight>(null);
  const bulbMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const isOnBase = !light.requiresPower || powerRestored;
  const targetColor = powerRestored ? light.color : light.emergencyColor ?? '#b91c1c';

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    let mult = isOnBase ? (powerRestored ? 1.0 : 0.72) : 0.34;
    if (blackoutActive && light.zoneId !== 'escape_area') {
      mult *= 0.08;
    } else if (light.flicker && light.flicker > 0) {
      const n = Math.sin(t * 19 + light.x * 1.7) * Math.cos(t * 31 + light.z * 2.3);
      if (n > 1 - light.flicker * 0.42) {
        mult *= 0.18;
      }
    }
    if (lightRef.current) {
      lightRef.current.intensity = light.intensity * 3.4 * mult;
    }
    if (bulbMatRef.current) {
      bulbMatRef.current.emissiveIntensity = Math.max(0.25, mult * 3.0);
    }
  });

  return (
    <group position={[light.x, light.y, light.z]}>
      {/* Ceiling fixture housing */}
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[1.65, 0.1, 0.28]} />
        <meshStandardMaterial color="#181a1d" metalness={0.6} roughness={0.5} />
      </mesh>
      {/* Glowing fluorescent tube */}
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[1.5, 0.045, 0.16]} />
        <meshStandardMaterial
          ref={bulbMatRef}
          color={targetColor}
          emissive={targetColor}
          emissiveIntensity={2.0}
        />
      </mesh>
      <pointLight
        ref={lightRef}
        color={targetColor}
        intensity={light.intensity * 3.4}
        distance={light.distance + 4}
        decay={1.2}
        castShadow={shadowsEnabled && (light.id === 'lt_patient' || light.id === 'lt_cs_c' || light.id === 'lt_exp')}
      />
    </group>
  );
}

function PropMesh({ prop, powerRestored }: { prop: PropDef; powerRestored: boolean }) {
  const tex = getFacilityTextures();
  const spinRef = useRef<THREE.Mesh>(null);
  const pulseRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (spinRef.current && prop.kind === 'generator') {
      spinRef.current.rotation.z += powerRestored ? 0.08 : 0.008;
    }
    if (pulseRef.current && prop.kind === 'containment_pod') {
      pulseRef.current.rotation.y = t * 0.65;
    }
  });

  const pos: [number, number, number] = [prop.x, prop.y ?? 0, prop.z];
  const rot: [number, number, number] = [0, prop.rotY ?? 0, 0];

  switch (prop.kind) {
    case 'blood_decal':
      return (
        <mesh position={[prop.x, 0.014, prop.z]} rotation={[-Math.PI / 2, 0, prop.x * 0.5]}>
          <planeGeometry args={[1.9 * (prop.scale ?? 1), 1.9 * (prop.scale ?? 1)]} />
          <meshStandardMaterial
            map={tex.bloodDecal}
            transparent
            opacity={0.86}
            roughness={0.3}
            depthWrite={false}
          />
        </mesh>
      );
    case 'broken_glass':
      return (
        <mesh position={[prop.x, 0.018, prop.z]} rotation={[-Math.PI / 2, 0, prop.z]}>
          <planeGeometry args={[1.5 * (prop.scale ?? 1), 1.5 * (prop.scale ?? 1)]} />
          <meshStandardMaterial
            map={tex.glassDecal}
            transparent
            opacity={0.85}
            roughness={0.12}
            metalness={0.75}
            depthWrite={false}
          />
        </mesh>
      );
    case 'bed':
      return (
        <group position={pos} rotation={rot}>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.16, 2.15]} />
            <meshStandardMaterial color="#3c4347" metalness={0.6} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.58, 0]}>
            <boxGeometry args={[0.98, 0.18, 2.0]} />
            <meshStandardMaterial color="#73716a" roughness={0.95} />
          </mesh>
          {/* Pillow */}
          <mesh position={[0, 0.71, -0.7]}>
            <boxGeometry args={[0.7, 0.12, 0.42]} />
            <meshStandardMaterial color="#9e9b94" roughness={0.95} />
          </mesh>
          {/* Headboard */}
          <mesh position={[0, 0.75, -1.04]}>
            <boxGeometry args={[1.08, 0.72, 0.07]} />
            <meshStandardMaterial color="#2a2f33" metalness={0.7} roughness={0.4} />
          </mesh>
          {[[-0.45, -0.95], [0.45, -0.95], [-0.45, 0.95], [0.45, 0.95]].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.21, lz]}>
              <cylinderGeometry args={[0.04, 0.04, 0.42, 6]} />
              <meshStandardMaterial color="#232629" metalness={0.8} roughness={0.4} />
            </mesh>
          ))}
        </group>
      );
    case 'desk':
    case 'table': {
      const tw = prop.w ?? 1.4;
      const td = prop.d ?? 0.9;
      const th = prop.h ?? 0.85;
      return (
        <group position={pos} rotation={rot}>
          <mesh position={[0, th, 0]} castShadow receiveShadow>
            <boxGeometry args={[tw, 0.08, td]} />
            <meshStandardMaterial color={prop.kind === 'desk' ? '#3d352e' : '#3a4146'} roughness={0.72} metalness={0.25} />
          </mesh>
          <mesh position={[-tw / 2 + 0.12, th / 2, 0]}>
            <boxGeometry args={[0.08, th, td - 0.1]} />
            <meshStandardMaterial color="#212529" metalness={0.6} roughness={0.5} />
          </mesh>
          <mesh position={[tw / 2 - 0.12, th / 2, 0]}>
            <boxGeometry args={[0.08, th, td - 0.1]} />
            <meshStandardMaterial color="#212529" metalness={0.6} roughness={0.5} />
          </mesh>
        </group>
      );
    }
    case 'shelf':
      return (
        <group position={pos} rotation={rot}>
          {[0.2, 0.85, 1.5, 2.05].map((sy, i) => (
            <mesh key={i} position={[0, sy, 0]}>
              <boxGeometry args={[2.3, 0.06, 0.65]} />
              <meshStandardMaterial color="#34383d" metalness={0.7} roughness={0.45} />
            </mesh>
          ))}
          {[[-1.1, -0.28], [1.1, -0.28], [-1.1, 0.28], [1.1, 0.28]].map(([px, pz], i) => (
            <mesh key={i} position={[px, 1.05, pz]}>
              <boxGeometry args={[0.07, 2.1, 0.07]} />
              <meshStandardMaterial color="#202427" metalness={0.8} roughness={0.4} />
            </mesh>
          ))}
        </group>
      );
    case 'crate':
      return (
        <mesh position={[prop.x, (prop.h ?? 1.0) / 2, prop.z]} rotation={rot} castShadow receiveShadow>
          <boxGeometry args={[prop.w ?? 1.0, prop.h ?? 1.0, prop.d ?? 1.0]} />
          <meshStandardMaterial color="#4a3e30" roughness={0.88} />
        </mesh>
      );
    case 'generator':
      return (
        <group position={pos} rotation={rot}>
          <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.9, 2.0, 3.9]} />
            <meshStandardMaterial color="#3c3a32" metalness={0.72} roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[2.0, 0.35, 4.0]} />
            <meshStandardMaterial map={tex.hazardStripe} roughness={0.65} />
          </mesh>
          {/* Rotating turbine wheel */}
          <mesh ref={spinRef} position={[0, 1.2, 2.02]}>
            <cylinderGeometry args={[0.58, 0.58, 0.16, 12]} />
            <meshStandardMaterial
              color={powerRestored ? '#d97706' : '#52525b'}
              emissive={powerRestored ? '#d97706' : '#000000'}
              emissiveIntensity={powerRestored ? 1.1 : 0}
              metalness={0.85}
              roughness={0.3}
            />
          </mesh>
        </group>
      );
    case 'monitor_bank':
      return (
        <group position={pos} rotation={rot}>
          <mesh position={[0, 0.85, 0]}>
            <boxGeometry args={[4.6, 0.8, 0.85]} />
            <meshStandardMaterial color="#1d2126" metalness={0.65} roughness={0.5} />
          </mesh>
          {[-1.5, -0.5, 0.5, 1.5].map((mx, i) => (
            <group key={i} position={[mx, 1.62, -0.05]}>
              <mesh>
                <boxGeometry args={[0.88, 0.62, 0.18]} />
                <meshStandardMaterial color="#111417" metalness={0.7} roughness={0.4} />
              </mesh>
              <mesh position={[0, 0, 0.098]}>
                <planeGeometry args={[0.76, 0.5]} />
                <meshStandardMaterial
                  color={powerRestored ? '#1e3a5f' : '#18181b'}
                  emissive={powerRestored ? (i === 1 ? '#dc2626' : '#2563eb') : '#1c1917'}
                  emissiveIntensity={powerRestored ? 1.35 : 0.25}
                />
              </mesh>
            </group>
          ))}
        </group>
      );
    case 'server_rack':
      return (
        <group position={pos} rotation={rot}>
          <mesh position={[0, 1.15, 0]} castShadow>
            <boxGeometry args={[0.85, 2.3, 2.0]} />
            <meshStandardMaterial color="#171a1f" metalness={0.78} roughness={0.38} />
          </mesh>
          {[0.4, 0.85, 1.3, 1.75].map((ly, i) => (
            <mesh key={i} position={[0.43, ly, (i - 1.5) * 0.35]}>
              <boxGeometry args={[0.02, 0.06, 0.18]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#ef4444' : '#38bdf8'}
                emissive={i % 2 === 0 ? '#ef4444' : '#38bdf8'}
                emissiveIntensity={powerRestored ? 2.4 : 0.5}
              />
            </mesh>
          ))}
        </group>
      );
    case 'specimen_pod':
      return (
        <group position={pos}>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.52, 0.58, 0.44, 16]} />
            <meshStandardMaterial color="#272b30" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.44, 0.44, 2.0, 16]} />
            <meshStandardMaterial
              color="#0ea5e9"
              emissive="#0369a1"
              emissiveIntensity={powerRestored ? 0.9 : 0.25}
              transparent
              opacity={0.38}
              roughness={0.1}
            />
          </mesh>
          <mesh position={[0, 2.52, 0]}>
            <cylinderGeometry args={[0.56, 0.52, 0.28, 16]} />
            <meshStandardMaterial color="#272b30" metalness={0.8} roughness={0.35} />
          </mesh>
        </group>
      );
    case 'containment_pod':
      return (
        <group position={pos}>
          {/* Heavy octagonal base */}
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[1.38, 1.5, 0.6, 8]} />
            <meshStandardMaterial color="#1f2024" metalness={0.82} roughness={0.35} />
          </mesh>
          {/* Glowing crimson containment glass */}
          <mesh position={[0, 1.75, 0]}>
            <cylinderGeometry args={[1.05, 1.05, 2.45, 16]} />
            <meshStandardMaterial
              color="#7f1d1d"
              emissive="#dc2626"
              emissiveIntensity={0.65}
              transparent
              opacity={0.32}
              roughness={0.12}
            />
          </mesh>
          {/* Spinning inner AI Core */}
          <mesh ref={pulseRef} position={[0, 1.75, 0]}>
            <octahedronGeometry args={[0.52, 1]} />
            <meshStandardMaterial
              color="#ef4444"
              emissive="#ff1e1e"
              emissiveIntensity={3.2}
              wireframe
            />
          </mesh>
          {/* Top clamp */}
          <mesh position={[0, 3.02, 0]}>
            <cylinderGeometry args={[1.45, 1.35, 0.42, 8]} />
            <meshStandardMaterial color="#191a1d" metalness={0.85} roughness={0.35} />
          </mesh>
        </group>
      );
    case 'iv_stand':
      return (
        <group position={pos}>
          <mesh position={[0, 0.9, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 1.8, 6]} />
            <meshStandardMaterial color="#8b9296" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.22, 0.25, 0.05, 6]} />
            <meshStandardMaterial color="#3c4043" metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      );
    case 'wheelchair':
      return (
        <group position={pos} rotation={rot}>
          <mesh position={[0, 0.48, 0]}>
            <boxGeometry args={[0.52, 0.08, 0.5]} />
            <meshStandardMaterial color="#1f2326" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.78, -0.22]}>
            <boxGeometry args={[0.52, 0.55, 0.06]} />
            <meshStandardMaterial color="#272b30" roughness={0.85} />
          </mesh>
          <mesh position={[-0.3, 0.34, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.3, 0.03, 6, 14]} />
            <meshStandardMaterial color="#52525b" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0.3, 0.34, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.3, 0.03, 6, 14]} />
            <meshStandardMaterial color="#52525b" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      );
    case 'pipe_cluster':
      return (
        <group position={pos} rotation={rot}>
          {[-0.22, 0, 0.22].map((oz, i) => (
            <mesh key={i} position={[0, 0, oz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.085, 0.085, 8.5, 8]} />
              <meshStandardMaterial color="#433831" metalness={0.72} roughness={0.55} />
            </mesh>
          ))}
        </group>
      );
    case 'vent':
      return (
        <group position={pos} rotation={rot}>
          <mesh>
            <boxGeometry args={[1.15, 0.52, 0.08]} />
            <meshStandardMaterial color="#23282b" metalness={0.8} roughness={0.45} />
          </mesh>
          {[-0.14, 0, 0.14].map((ly, i) => (
            <mesh key={i} position={[0, ly, 0.045]}>
              <boxGeometry args={[1.0, 0.04, 0.02]} />
              <meshStandardMaterial color="#090a0b" />
            </mesh>
          ))}
        </group>
      );
    case 'camera':
      return (
        <group position={pos} rotation={rot}>
          <mesh>
            <boxGeometry args={[0.18, 0.14, 0.34]} />
            <meshStandardMaterial color="#1f2326" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0.05, 0.02, 0.18]}>
            <sphereGeometry args={[0.025, 6, 6]} />
            <meshStandardMaterial color="#dc2626" emissive="#dc2626" emissiveIntensity={3.0} />
          </mesh>
        </group>
      );
    case 'chair':
      return (
        <group position={pos} rotation={rot}>
          <mesh position={[0, 0.44, 0]}>
            <boxGeometry args={[0.48, 0.07, 0.48]} />
            <meshStandardMaterial color="#22252a" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.72, -0.22]}>
            <boxGeometry args={[0.46, 0.52, 0.06]} />
            <meshStandardMaterial color="#22252a" roughness={0.8} />
          </mesh>
        </group>
      );
    case 'elevator_frame':
      return (
        <group position={pos} rotation={rot}>
          <mesh position={[0, 1.45, 0]}>
            <boxGeometry args={[3.2, 2.9, 0.35]} />
            <meshStandardMaterial color="#262c28" metalness={0.78} roughness={0.42} />
          </mesh>
          <mesh position={[-0.78, 1.35, 0.19]}>
            <boxGeometry args={[1.45, 2.55, 0.05]} />
            <meshStandardMaterial color="#3c4640" metalness={0.82} roughness={0.35} />
          </mesh>
          <mesh position={[0.78, 1.35, 0.19]}>
            <boxGeometry args={[1.45, 2.55, 0.05]} />
            <meshStandardMaterial color="#3c4640" metalness={0.82} roughness={0.35} />
          </mesh>
          {/* EXIT green beacon */}
          <mesh position={[0, 2.85, 0.24]}>
            <boxGeometry args={[1.15, 0.26, 0.08]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={3.2} />
          </mesh>
        </group>
      );
    default:
      return null;
  }
}

function WorldItemMesh({ item }: { item: WorldItemDef }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = item.y + Math.sin(clock.getElapsedTime() * 2.5 + item.x) * 0.045;
    ref.current.rotation.y = clock.getElapsedTime() * 0.8;
  });

  const color =
    item.category === 'key' ? '#f59e0b' :
    item.category === 'keycard' ? '#38bdf8' :
    item.category === 'evidence' ? '#e5e2dc' :
    item.id.startsWith('medkit') ? '#22c55e' :
    '#fde047';

  return (
    <group ref={ref} position={[item.x, item.y, item.z]}>
      {item.id === 'flashlight' ? (
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.04, 0.34, 10]} />
          <meshStandardMaterial color="#1f2937" emissive="#facc15" emissiveIntensity={0.45} metalness={0.8} roughness={0.3} />
        </mesh>
      ) : item.category === 'evidence' ? (
        <mesh rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[0.24, 0.02, 0.32]} />
          <meshStandardMaterial color="#ebe6da" emissive="#d6d0c0" emissiveIntensity={0.38} roughness={0.9} />
        </mesh>
      ) : (
        <mesh>
          <boxGeometry args={[0.22, 0.14, 0.16]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.15} metalness={0.5} roughness={0.3} />
        </mesh>
      )}
      <pointLight color={color} intensity={1.8} distance={3.2} decay={2} />
    </group>
  );
}

function DustParticles({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 34;
      arr[i * 3 + 1] = Math.random() * 3.1;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 38;
    }
    return arr;
  }, [count]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.04) * 0.03;
    ref.current.position.y = Math.sin(clock.getElapsedTime() * 0.25) * 0.06;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.045} color="#cbd5e1" transparent opacity={0.32} sizeAttenuation />
    </points>
  );
}

export function FacilityScene() {
  const openDoors = useGameStore((s) => s.openDoors);
  const unlockedDoors = useGameStore((s) => s.unlockedDoors);
  const collectedWorldItems = useGameStore((s) => s.collectedWorldItems);
  const flags = useGameStore((s) => s.flags);
  const blackoutActive = useGameStore((s) => s.blackoutActive);
  const shadowPos = useGameStore((s) => s.shadowPos);
  const quality = useGameStore((s) => s.settings.graphicsQuality);

  const tex = useMemo(() => getFacilityTextures(), []);
  const powerRestored = Boolean(flags.power_restored);
  const shadowsEnabled = quality === 'high';
  const dustCount = quality === 'high' ? 420 : quality === 'medium' ? 220 : 90;

  return (
    <group name="blackwood-institute">
      {/* Ambient bounce so silhouettes, blood decals & corridor architecture stay readable in low light */}
      <ambientLight intensity={powerRestored ? 0.85 : 0.48} color={powerRestored ? '#b5c8da' : '#a86464'} />
      <hemisphereLight args={[powerRestored ? '#8fb2d4' : '#854040', '#2d2f34', powerRestored ? 0.95 : 0.62]} />

      {/* Room Floors */}
      {ZONES.map((z) => {
        const w = z.x2 - z.x1;
        const d = z.z2 - z.z1;
        const cx = (z.x1 + z.x2) / 2;
        const cz = (z.z1 + z.z2) / 2;
        const map =
          z.floorType === 'tile' ? tex.floorTile :
          z.floorType === 'grate' ? tex.floorGrate :
          z.floorType === 'lab' ? tex.floorLab :
          z.floorType === 'carpet' ? tex.floorCarpet :
          tex.floorConcrete;
        return (
          <mesh key={z.id} position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[w, d]} />
            <meshStandardMaterial
              map={map}
              color="#c8cdd1"
              roughness={z.floorType === 'lab' ? 0.45 : 0.82}
              metalness={z.floorType === 'grate' ? 0.55 : 0.12}
            />
          </mesh>
        );
      })}

      {/* Facility Ceiling */}
      <mesh position={[0, MAP_BOUNDS.wallHeight, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[42, 44]} />
        <meshStandardMaterial map={tex.ceilingTile} color="#8c9094" roughness={0.95} />
      </mesh>

      {/* Walls, Pillars & Glass Partitions */}
      {WALLS.map((w, idx) => {
        const h = w.h ?? MAP_BOUNDS.wallHeight;
        if (w.kind === 'glass') {
          return (
            <mesh key={idx} position={[w.x, h / 2, w.z]}>
              <boxGeometry args={[w.w, h - 0.5, w.d]} />
              <meshStandardMaterial
                color="#93c5fd"
                transparent
                opacity={0.22}
                roughness={0.08}
                metalness={0.8}
              />
            </mesh>
          );
        }
        return (
          <mesh key={idx} position={[w.x, h / 2, w.z]} castShadow={shadowsEnabled} receiveShadow>
            <boxGeometry args={[w.w, h, w.d]} />
            <meshStandardMaterial
              map={w.kind === 'pillar' ? tex.wallPeeling : tex.wallConcrete}
              color={w.kind === 'pillar' ? '#6c7275' : '#95999c'}
              roughness={0.88}
              metalness={0.08}
            />
          </mesh>
        );
      })}

      {/* Interactive Doors */}
      {DOORS.map((door) => (
        <DoorMesh
          key={door.id}
          door={door}
          isOpen={openDoors.includes(door.id)}
          isUnlocked={unlockedDoors.includes(door.id)}
        />
      ))}

      {/* Hiding Lockers & Cabinets */}
      {LOCKERS.map((lk) => (
        <group key={lk.id} position={[lk.x, 0, lk.z]} rotation={[0, lk.facing, 0]}>
          <mesh position={[0, 1.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.78, 2.16, 0.72]} />
            <meshStandardMaterial
              map={tex.lockerMetal}
              color={lk.kind === 'cabinet' ? '#7a8a8e' : '#8596a0'}
              metalness={0.62}
              roughness={0.48}
            />
          </mesh>
        </group>
      ))}

      {/* Terminals */}
      {TERMINALS.map((term) => {
        const online = !term.requiresFlag || Boolean(flags[term.requiresFlag]);
        const screenColor =
          term.kind === 'containment_core' ? '#ef4444' :
          term.kind === 'escape_override' ? '#22c55e' :
          online ? '#38bdf8' : '#d97706';
        return (
          <group key={term.id} position={[term.x, term.y, term.z]} rotation={[0, term.facing, 0]}>
            <mesh position={[0, -0.35, 0]}>
              <boxGeometry args={[0.76, 1.3, 0.45]} />
              <meshStandardMaterial color="#1f2328" metalness={0.7} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.14, 0.24]}>
              <planeGeometry args={[0.62, 0.44]} />
              <meshStandardMaterial color={screenColor} emissive={screenColor} emissiveIntensity={online ? 2.1 : 0.7} />
            </mesh>
            <pointLight color={screenColor} intensity={2.2} distance={4.5} decay={2} position={[0, 0.2, 0.5]} />
          </group>
        );
      })}

      {/* Props & Environmental Storytelling */}
      {PROPS.map((prop) => (
        <PropMesh key={prop.id} prop={prop} powerRestored={powerRestored} />
      ))}

      {/* Collectible Items */}
      {WORLD_ITEMS.filter((i) => !collectedWorldItems.includes(i.id)).map((item) => (
        <WorldItemMesh key={item.id} item={item} />
      ))}

      {/* Facility Lights */}
      {LIGHTS.map((lt) => (
        <FacilityLight
          key={lt.id}
          light={lt}
          powerRestored={powerRestored}
          blackoutActive={blackoutActive}
          shadowsEnabled={shadowsEnabled}
        />
      ))}

      {/* Fleeting psychological shadow apparition */}
      {shadowPos && (
        <group position={[shadowPos.x, 0, shadowPos.z]}>
          <mesh position={[0, 1.15, 0]}>
            <capsuleGeometry args={[0.26, 1.55, 6, 10]} />
            <meshBasicMaterial color="#020203" transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 2.02, 0.22]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshBasicMaterial color="#dc2626" />
          </mesh>
        </group>
      )}

      {/* Atmospheric Dust */}
      <DustParticles count={dustCount} />
    </group>
  );
}
