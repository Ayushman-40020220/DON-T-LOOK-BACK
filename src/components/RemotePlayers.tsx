import { Html } from '@react-three/drei';
import { useGameStore } from '../store/gameStore';

/**
 * Renders connected cooperative multiplayer teammates inside Blackwood Institute.
 */
export function RemotePlayers() {
  const players = useGameStore((s) => s.mp.players);
  const myId = useGameStore((s) => s.mp.playerId);

  const others = players.filter((p) => p.id !== myId && !p.hidingLockerId);
  if (others.length === 0) return null;

  return (
    <group name="remote-players">
      {others.map((p) => (
        <group key={p.id} position={[p.x, p.downed ? 0.35 : 0, p.z]} rotation={[p.downed ? Math.PI / 2 : 0, p.rotY, 0]}>
          {/* Body */}
          <mesh position={[0, p.crouching ? 0.72 : 1.0, 0]} castShadow>
            <capsuleGeometry args={[0.24, p.crouching ? 0.55 : 0.9, 6, 10]} />
            <meshStandardMaterial color={p.downed ? '#7f1d1d' : p.color} roughness={0.65} />
          </mesh>
          {/* Head */}
          <mesh position={[0, p.crouching ? 1.25 : 1.65, 0]}>
            <sphereGeometry args={[0.17, 10, 10]} />
            <meshStandardMaterial color="#d6c2ae" roughness={0.75} />
          </mesh>
          {/* Teammate Flashlight */}
          {p.flashlightOn && !p.downed && (
            <pointLight
              color="#fff4d6"
              intensity={4.5}
              distance={9}
              decay={2}
              position={[0, 1.4, 0.8]}
            />
          )}
          {/* Minimal overhead nameplate */}
          <Html position={[0, p.crouching ? 1.7 : 2.15, 0]} center distanceFactor={14}>
            <div
              className="font-mono"
              style={{
                fontSize: '10px',
                padding: '2px 6px',
                background: p.downed ? 'rgba(185,28,28,0.85)' : 'rgba(5,5,7,0.75)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#fff',
                whiteSpace: 'nowrap',
                letterSpacing: '0.06em',
              }}
            >
              {p.downed ? `REVIVE ${p.name}` : p.name}
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}
