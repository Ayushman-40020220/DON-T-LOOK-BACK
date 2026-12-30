import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { FacilityScene } from './FacilityScene';
import { ObserverMesh } from './ObserverMesh';

/**
 * Live 3D Blackwood Institute backdrop sweeping slowly behind the Main Menu.
 */
export function MenuBackground3D() {
  const { camera } = useThree();
  const obsPosRef = useRef({ x: -1.5, z: -3.2 });

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // Eerie slow dolly in South Corridor looking north toward the Research Lab doorway
    camera.position.set(
      Math.sin(t * 0.16) * 5.2,
      1.75 + Math.sin(t * 0.45) * 0.06,
      1.6 + Math.cos(t * 0.11) * 1.1
    );
    camera.lookAt(Math.sin(t * 0.12) * 1.4, 1.45, -7.0);
    obsPosRef.current.x = Math.sin(t * 0.35) * 3.8;
    obsPosRef.current.z = -10.0;
  });

  return (
    <>
      <color attach="background" args={['#090708']} />
      <fogExp2 attach="fog" args={['#0c0708', 0.042]} />
      {/* Dramatic cinematic corridor rim lights so the title backdrop pops */}
      <pointLight color="#dc2626" intensity={32} distance={22} decay={1.6} position={[0, 2.6, -9.2]} />
      <pointLight color="#64748b" intensity={20} distance={18} decay={1.6} position={[2.2, 2.5, -1.5]} />
      <pointLight color="#991b1b" intensity={18} distance={14} decay={1.6} position={[-3.5, 2.2, -5.0]} />
      <FacilityScene />
      <ObserverMesh
        position={obsPosRef.current}
        rotationY={0}
        state="PATROL"
        visible={true}
        isAttacking={false}
      />
    </>
  );
}
