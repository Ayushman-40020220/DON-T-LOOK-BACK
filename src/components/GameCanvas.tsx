import { Canvas } from '@react-three/fiber';
import { Component, type ReactNode, Suspense } from 'react';
import { useGameStore } from '../store/gameStore';
import { FacilityScene } from './FacilityScene';
import { MenuBackground3D } from './MenuBackground3D';
import { PlayerController } from './PlayerController';
import { RemotePlayers } from './RemotePlayers';

class WebGLErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: '#050507',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            textAlign: 'center',
            color: '#ece8e1',
          }}
        >
          <h2 className="font-display" style={{ color: '#dc2626', marginBottom: '0.75rem', letterSpacing: '0.18em' }}>
            RENDERER INITIALIZATION NOTICE
          </h2>
          <p style={{ maxWidth: '480px', color: '#a19b92', fontSize: '0.9rem', lineHeight: 1.6 }}>
            WebGL 3D context could not be initialized ({this.state.message}). Please ensure hardware acceleration is enabled in your browser and reload.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

export function GameCanvas() {
  const phase = useGameStore((s) => s.phase);
  const quality = useGameStore((s) => s.settings.graphicsQuality);
  const flags = useGameStore((s) => s.flags);

  const dpr: [number, number] =
    quality === 'high' ? [1, 2] : quality === 'medium' ? [1, 1.4] : [0.75, 1];
  const fogDensity = flags.power_restored ? 0.032 : 0.044;

  return (
    <WebGLErrorBoundary>
      <div style={{ position: 'fixed', inset: 0, zIndex: 0 }}>
        <Canvas
          dpr={dpr}
          shadows={quality === 'high'}
          camera={{ fov: 72, near: 0.1, far: 70 }}
          gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            {phase === 'menu' || phase === 'exited' ? (
              <MenuBackground3D />
            ) : (
              <>
                <color attach="background" args={['#040406']} />
                <fogExp2 attach="fog" args={[flags.power_restored ? '#090c10' : '#080506', fogDensity]} />
                <FacilityScene />
                <RemotePlayers />
                <PlayerController />
              </>
            )}
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
