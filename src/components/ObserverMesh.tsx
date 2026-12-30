import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import type { ObserverState } from '../types/game';

interface ObserverMeshProps {
  position: { x: number; z: number };
  rotationY: number;
  state: ObserverState;
  visible: boolean;
  isAttacking: boolean;
}

/**
 * Articulated tall humanoid horror entity: THE OBSERVER.
 * Procedural animations react dynamically to its AI state.
 */
export function ObserverMesh({
  position,
  rotationY,
  state,
  visible,
  isAttacking,
}: ObserverMeshProps) {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const eyeLightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!rootRef.current) return;

    rootRef.current.position.set(position.x, 0, position.z);
    rootRef.current.rotation.y = rotationY;
    rootRef.current.visible = visible;

    const isHunt = state === 'HUNT';
    const isSearch = state === 'SEARCH' || state === 'INVESTIGATE';
    const isAmbush = state === 'AMBUSH';
    const strideSpeed = isHunt ? 9.5 : isSearch ? 4.8 : 3.2;
    const strideAmp = isAmbush ? 0 : isHunt ? 0.62 : 0.34;

    // Breathing + eerie hunch
    if (torsoRef.current) {
      torsoRef.current.position.y = 1.48 + Math.sin(t * (isHunt ? 7 : 2.2)) * 0.035;
      torsoRef.current.rotation.x = isAttacking ? 0.55 : isHunt ? 0.28 : isSearch ? 0.14 : 0.05;
    }

    // Twitching unnatural head rotation
    if (headRef.current) {
      const twitch = Math.sin(t * 17.3) > 0.94 ? (Math.sin(t * 41) * 0.28) : 0;
      const scan = isSearch ? Math.sin(t * 2.1) * 0.45 : isAmbush ? 0.18 : 0;
      headRef.current.rotation.y = scan + twitch;
      headRef.current.rotation.z = (isAmbush ? 0.26 : Math.sin(t * 1.4) * 0.08) + twitch * 0.6;
    }

    // Legs
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = Math.sin(t * strideSpeed) * strideAmp;
      rightLegRef.current.rotation.x = -Math.sin(t * strideSpeed) * strideAmp;
    }

    // Elongated arms
    if (leftArmRef.current && rightArmRef.current) {
      if (isAttacking) {
        leftArmRef.current.rotation.x = -1.65;
        rightArmRef.current.rotation.x = -1.85;
      } else if (isHunt) {
        leftArmRef.current.rotation.x = -0.75 + Math.sin(t * strideSpeed) * 0.45;
        rightArmRef.current.rotation.x = -0.75 - Math.sin(t * strideSpeed) * 0.45;
      } else {
        leftArmRef.current.rotation.x = -Math.sin(t * strideSpeed) * (strideAmp * 0.8);
        rightArmRef.current.rotation.x = Math.sin(t * strideSpeed) * (strideAmp * 0.8);
      }
      leftArmRef.current.rotation.z = 0.12 + Math.sin(t * 2.2) * 0.04;
      rightArmRef.current.rotation.z = -0.12 - Math.sin(t * 2.2) * 0.04;
    }

    // Eye sensor pulse
    if (eyeLightRef.current) {
      eyeLightRef.current.intensity = isHunt
        ? 4.6 + Math.sin(t * 16) * 1.2
        : isAmbush
          ? 2.2
          : 1.5 + Math.sin(t * 4) * 0.4;
    }
  });

  const eyeColor = state === 'HUNT' ? '#ff1f1f' : state === 'AMBUSH' ? '#ff5500' : state === 'SEARCH' ? '#f59e0b' : '#b91c1c';

  return (
    <group ref={rootRef} name="the-observer">
      {/* Grounded contact shadow halo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.62, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.62} />
      </mesh>

      {/* Left Leg */}
      <group ref={leftLegRef} position={[-0.17, 0.98, 0]}>
        <mesh position={[0, -0.45, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.055, 0.98, 8]} />
          <meshStandardMaterial color="#141418" roughness={0.55} metalness={0.55} />
        </mesh>
        <mesh position={[0, -0.94, 0.06]}>
          <boxGeometry args={[0.14, 0.09, 0.26]} />
          <meshStandardMaterial color="#0c0c10" roughness={0.6} metalness={0.6} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} position={[0.17, 0.98, 0]}>
        <mesh position={[0, -0.45, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.055, 0.98, 8]} />
          <meshStandardMaterial color="#141418" roughness={0.55} metalness={0.55} />
        </mesh>
        <mesh position={[0, -0.94, 0.06]}>
          <boxGeometry args={[0.14, 0.09, 0.26]} />
          <meshStandardMaterial color="#0c0c10" roughness={0.6} metalness={0.6} />
        </mesh>
      </group>

      {/* Torso Group */}
      <group ref={torsoRef} position={[0, 1.48, 0]}>
        {/* Lower spine */}
        <mesh position={[0, -0.25, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.12, 0.56, 8]} />
          <meshStandardMaterial color="#111116" roughness={0.5} metalness={0.65} />
        </mesh>

        {/* Ribcage / chest plate */}
        <mesh position={[0, 0.24, 0.02]} castShadow>
          <boxGeometry args={[0.52, 0.58, 0.3]} />
          <meshStandardMaterial color="#17171c" roughness={0.42} metalness={0.72} />
        </mesh>

        {/* Exposed glowing biomechanical core */}
        <mesh position={[0, 0.26, 0.17]}>
          <sphereGeometry args={[0.075, 12, 12]} />
          <meshStandardMaterial color={eyeColor} emissive={eyeColor} emissiveIntensity={2.8} />
        </mesh>

        {/* Metallic rib struts */}
        {[-0.1, 0.04, 0.18].map((ry, i) => (
          <mesh key={i} position={[0, ry + 0.12, 0.15]}>
            <boxGeometry args={[0.46 - i * 0.04, 0.035, 0.05]} />
            <meshStandardMaterial color="#383c42" metalness={0.85} roughness={0.3} />
          </mesh>
        ))}

        {/* Shoulder cables / collar */}
        <mesh position={[-0.24, 0.56, 0]} rotation={[0, 0, -0.22]}>
          <cylinderGeometry args={[0.025, 0.025, 0.34, 6]} />
          <meshStandardMaterial color="#2c2424" metalness={0.5} roughness={0.6} />
        </mesh>
        <mesh position={[0.24, 0.56, 0]} rotation={[0, 0, 0.22]}>
          <cylinderGeometry args={[0.025, 0.025, 0.34, 6]} />
          <meshStandardMaterial color="#2c2424" metalness={0.5} roughness={0.6} />
        </mesh>

        {/* Head */}
        <group ref={headRef} position={[0, 0.78, 0.04]}>
          <mesh castShadow>
            <boxGeometry args={[0.28, 0.36, 0.29]} />
            <meshStandardMaterial color="#15151a" roughness={0.35} metalness={0.78} />
          </mesh>
          {/* Faceplate */}
          <mesh position={[0, 0.02, 0.145]}>
            <boxGeometry args={[0.22, 0.26, 0.03]} />
            <meshStandardMaterial color="#09090b" roughness={0.2} metalness={0.9} />
          </mesh>
          {/* Glowing Tracker Eye Slit */}
          <mesh position={[0, 0.05, 0.165]}>
            <boxGeometry args={[0.17, 0.045, 0.02]} />
            <meshStandardMaterial color={eyeColor} emissive={eyeColor} emissiveIntensity={4.0} />
          </mesh>
          {/* Inner pupil dot */}
          <mesh position={[0, 0.05, 0.175]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshStandardMaterial color="#ffffff" emissive={eyeColor} emissiveIntensity={5.0} />
          </mesh>
          {/* Subtle unsettling crimson gaze light */}
          <pointLight
            ref={eyeLightRef}
            color={eyeColor}
            intensity={2.0}
            distance={6.5}
            decay={2}
            position={[0, 0.04, 0.35]}
          />
        </group>

        {/* Left Elongated Arm */}
        <group ref={leftArmRef} position={[-0.34, 0.48, 0]}>
          <mesh position={[0, -0.42, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.042, 0.92, 8]} />
            <meshStandardMaterial color="#131317" roughness={0.5} metalness={0.62} />
          </mesh>
          {/* Clawed fingers */}
          {[-0.03, 0, 0.03].map((ox, i) => (
            <mesh key={i} position={[ox, -0.94, 0.05]} rotation={[0.35, 0, 0]}>
              <coneGeometry args={[0.015, 0.22, 5]} />
              <meshStandardMaterial color="#4b4f56" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>

        {/* Right Elongated Arm */}
        <group ref={rightArmRef} position={[0.34, 0.48, 0]}>
          <mesh position={[0, -0.42, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.042, 0.92, 8]} />
            <meshStandardMaterial color="#131317" roughness={0.5} metalness={0.62} />
          </mesh>
          {[-0.03, 0, 0.03].map((ox, i) => (
            <mesh key={i} position={[ox, -0.94, 0.05]} rotation={[0.35, 0, 0]}>
              <coneGeometry args={[0.015, 0.22, 5]} />
              <meshStandardMaterial color="#4b4f56" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
