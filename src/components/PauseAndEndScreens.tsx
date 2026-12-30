import { useState } from 'react';
import { Activity, Brain, Eye, RotateCcw, Skull } from 'lucide-react';
import { getZoneById } from '../data/facilityMap';
import { ENDINGS } from '../data/narrative';
import { useGameStore } from '../store/gameStore';
import { SettingsPanel } from './MainMenu';

export function PauseAndEndScreens() {
  const phase = useGameStore((s) => s.phase);
  const closeOverlay = useGameStore((s) => s.closeOverlay);
  const restartCheckpoint = useGameStore((s) => s.restartCheckpoint);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const setPhase = useGameStore((s) => s.setPhase);
  const telemetry = useGameStore((s) => s.observerTelemetry);
  const endingId = useGameStore((s) => s.endingId);
  const collectedDocs = useGameStore((s) => s.collectedDocs);
  const elapsedTime = useGameStore((s) => s.elapsedTime);

  const [pauseTab, setPauseTab] = useState<'main' | 'settings' | 'ai'>('main');

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (phase === 'paused') {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 60,
          background: 'rgba(4,4,6,0.78)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
        }}
      >
        {pauseTab === 'settings' ? (
          <SettingsPanel onClose={() => setPauseTab('main')} />
        ) : pauseTab === 'ai' ? (
          <div className="glass-panel fade-in" style={{ width: '100%', maxWidth: '500px', padding: '1.65rem', borderTop: '2px solid #dc2626' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 className="font-display" style={{ fontSize: '1.05rem', letterSpacing: '0.16em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Brain size={17} color="#dc2626" /> OBSERVER AI TELEMETRY
              </h2>
              <button onClick={() => setPauseTab('main')} className="btn-outline" style={{ fontSize: '0.7rem' }}>Back</button>
            </div>
            <div className="font-mono" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', fontSize: '0.74rem', marginBottom: '1rem' }}>
              <div style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ color: '#68635c', fontSize: '0.6rem' }}>STATE</div>
                <div style={{ color: '#f87171', fontWeight: 700, fontSize: '0.9rem' }}>{telemetry.state}</div>
              </div>
              <div style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ color: '#68635c', fontSize: '0.6rem' }}>ADAPTATION</div>
                <div style={{ color: '#fbbf24', fontWeight: 700, fontSize: '0.9rem' }}>{Math.round(telemetry.adaptationLevel * 100)}%</div>
              </div>
              <div style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ color: '#68635c', fontSize: '0.6rem' }}>FOOTSTEP SENSITIVITY</div>
                <div style={{ color: '#ece8e1' }}>{telemetry.footstepSensitivity.toFixed(2)}x</div>
              </div>
              <div style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ color: '#68635c', fontSize: '0.6rem' }}>LOCKER SUSPICION</div>
                <div style={{ color: '#ece8e1' }}>{Math.round(telemetry.lockerSuspicion * 100)}%</div>
              </div>
              <div style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ color: '#68635c', fontSize: '0.6rem' }}>LOCKERS CHECKED</div>
                <div style={{ color: '#ece8e1' }}>{telemetry.lockerChecksPerformed}</div>
              </div>
              <div style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ color: '#68635c', fontSize: '0.6rem' }}>TOP ROUTE</div>
                <div style={{ color: '#ece8e1' }}>{telemetry.topRouteZone ? getZoneById(telemetry.topRouteZone).name : 'Learning...'}</div>
              </div>
            </div>
            <div className="font-mono" style={{ padding: '0.65rem', background: 'rgba(0,0,0,0.5)', borderLeft: '2px solid #dc2626', fontSize: '0.7rem', color: '#d4d4d8' }}>
              &gt; {telemetry.recentLog}
            </div>
          </div>
        ) : (
          <div className="glass-panel fade-in" style={{ width: '100%', maxWidth: '380px', padding: '2rem', borderTop: '2px solid #dc2626', textAlign: 'center' }}>
            <h2 className="font-display" style={{ fontSize: '1.5rem', letterSpacing: '0.24em', marginBottom: '1.5rem' }}>
              PAUSED
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <button onClick={closeOverlay} className="btn-solid">Resume</button>
              <button onClick={() => { setPauseTab('ai'); }} className="btn-outline">
                <Activity size={14} /> AI Telemetry ({telemetry.state})
              </button>
              <button onClick={() => { restartCheckpoint(); setPauseTab('main'); }} className="btn-outline">
                <RotateCcw size={14} /> Restart Checkpoint
              </button>
              <button onClick={() => setPauseTab('settings')} className="btn-outline">Settings</button>
              <button onClick={() => { setPauseTab('main'); setPhase('menu'); }} className="btn-outline">Return to Main Menu</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (phase === 'gameover') {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 70,
          background: 'radial-gradient(circle, rgba(69,10,10,0.72) 0%, rgba(4,4,6,0.97) 75%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          textAlign: 'center',
        }}
      >
        <div className="fade-in" style={{ maxWidth: '460px' }}>
          <Skull size={48} color="#dc2626" style={{ margin: '0 auto 1rem' }} />
          <h1 className="font-display" style={{ fontSize: '2.6rem', letterSpacing: '0.2em', color: '#ef4444', marginBottom: '0.5rem' }}>
            TERMINATED
          </h1>
          <p className="font-mono" style={{ fontSize: '0.78rem', color: '#a19b92', marginBottom: '1.8rem' }}>
            THE OBSERVER learned your pattern ({Math.round(telemetry.adaptationLevel * 100)}% adaptation).
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button onClick={() => startNewGame(true)} className="btn-solid">
              Try Again
            </button>
            <button onClick={() => setPhase('menu')} className="btn-outline">
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'ending' && endingId) {
    const ending = ENDINGS[endingId];
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 70,
          background: 'rgba(4,4,6,0.95)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          textAlign: 'center',
        }}
      >
        <div className="glass-panel fade-in" style={{ maxWidth: '560px', padding: '2.2rem', borderTop: `3px solid ${ending.accent}` }}>
          <Eye size={34} color={ending.accent} style={{ margin: '0 auto 0.8rem' }} />
          <div className="font-mono" style={{ fontSize: '0.7rem', letterSpacing: '0.22em', color: ending.accent, marginBottom: '0.35rem' }}>
            {ending.subtitle}
          </div>
          <h1 className="font-display" style={{ fontSize: '2.2rem', letterSpacing: '0.16em', marginBottom: '1rem' }}>
            {ending.title}
          </h1>
          <p style={{ fontSize: '0.92rem', lineHeight: 1.7, color: '#d6d3cd', marginBottom: '1.6rem' }}>
            {ending.summary}
          </p>
          <div className="font-mono" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem', marginBottom: '1.8rem', fontSize: '0.74rem' }}>
            <div style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.04)' }}>
              <div style={{ color: '#68635c', fontSize: '0.6rem' }}>TIME</div>
              <div>{formatTime(elapsedTime)}</div>
            </div>
            <div style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.04)' }}>
              <div style={{ color: '#68635c', fontSize: '0.6rem' }}>EVIDENCE</div>
              <div>{collectedDocs.length}/6</div>
            </div>
            <div style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.04)' }}>
              <div style={{ color: '#68635c', fontSize: '0.6rem' }}>AI ADAPTATION</div>
              <div>{Math.round(telemetry.adaptationLevel * 100)}%</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button onClick={() => startNewGame(true)} className="btn-solid">Play Again</button>
            <button onClick={() => setPhase('menu')} className="btn-outline">Main Menu</button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'exited') {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 70,
          background: '#050507',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          textAlign: 'center',
        }}
      >
        <p className="font-display" style={{ fontSize: '1.4rem', letterSpacing: '0.2em', color: '#a19b92' }}>
          SIGNAL TERMINATED
        </p>
        <p style={{ fontSize: '0.84rem', color: '#68635c' }}>You may close this tab or return to Blackwood Institute.</p>
        <button onClick={() => setPhase('menu')} className="btn-outline">Return to Main Menu</button>
      </div>
    );
  }

  return null;
}
