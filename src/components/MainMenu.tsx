import { useState } from 'react';
import { Award, Play, Settings as SettingsIcon, Users, Volume2, X } from 'lucide-react';
import { audioEngine } from '../game/audioEngine';
import { hasSavedCheckpoint } from '../game/storage';
import { useGameStore } from '../store/gameStore';
import type { GraphicsQuality } from '../types/game';
import { MultiplayerPanel } from './MultiplayerPanel';

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const setAndApply = (partial: Partial<typeof settings>) => {
    updateSettings(partial);
    audioEngine.applySettings({ ...settings, ...partial });
  };

  return (
    <div
      className="glass-panel fade-in"
      style={{ width: '100%', maxWidth: '480px', padding: '1.65rem', borderTop: '2px solid #dc2626' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
        <h2 className="font-display" style={{ fontSize: '1.08rem', letterSpacing: '0.18em', display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <SettingsIcon size={17} color="#dc2626" /> SETTINGS
        </h2>
        <button onClick={onClose} className="btn-outline" style={{ padding: '0.3rem 0.55rem' }}>
          <X size={15} />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {[
          { label: 'Master Volume', key: 'masterVolume' as const, val: settings.masterVolume },
          { label: 'Music / Drone', key: 'musicVolume' as const, val: settings.musicVolume },
          { label: 'Sound Effects', key: 'sfxVolume' as const, val: settings.sfxVolume },
        ].map((row) => (
          <div key={row.key}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.3rem', color: '#ece8e1' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Volume2 size={13} color="#a19b92" /> {row.label}
              </span>
              <span className="font-mono" style={{ color: '#a19b92' }}>{Math.round(row.val * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={row.val}
              onChange={(e) => setAndApply({ [row.key]: parseFloat(e.target.value) })}
            />
          </div>
        ))}

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.3rem' }}>
            <span>Mouse Sensitivity</span>
            <span className="font-mono" style={{ color: '#a19b92' }}>{settings.mouseSensitivity.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.4}
            step={0.1}
            value={settings.mouseSensitivity}
            onChange={(e) => setAndApply({ mouseSensitivity: parseFloat(e.target.value) })}
          />
        </div>

        <div>
          <div style={{ fontSize: '0.75rem', marginBottom: '0.45rem' }}>Graphics Quality</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem' }}>
            {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
              <button
                key={q}
                onClick={() => setAndApply({ graphicsQuality: q })}
                className={settings.graphicsQuality === q ? 'btn-solid' : 'btn-outline'}
                style={{ fontSize: '0.7rem' }}
              >
                {q.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.78rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={settings.invertY}
            onChange={(e) => setAndApply({ invertY: e.target.checked })}
          />
          Invert Vertical Look (Y-Axis)
        </label>
      </div>
    </div>
  );
}

export function MainMenu() {
  const phase = useGameStore((s) => s.phase);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const continueSavedGame = useGameStore((s) => s.continueSavedGame);
  const setPhase = useGameStore((s) => s.setPhase);

  const [subPanel, setSubPanel] = useState<'none' | 'mp' | 'settings' | 'credits'>('none');
  const canContinue = hasSavedCheckpoint();

  if (phase !== 'menu') return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'linear-gradient(90deg, rgba(4,4,6,0.92) 0%, rgba(4,4,6,0.52) 48%, rgba(4,4,6,0.28) 100%)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 clamp(2rem, 7vw, 6.5rem)',
      }}
    >
      {subPanel === 'none' ? (
        <div className="fade-in" style={{ maxWidth: '520px' }}>
          <div
            className="font-mono"
            style={{
              fontSize: '0.7rem',
              letterSpacing: '0.32em',
              color: '#dc2626',
              marginBottom: '0.7rem',
              textTransform: 'uppercase',
            }}
          >
            BLACKWOOD INSTITUTE · ARCHIVE 09
          </div>
          <h1
            className="font-display flicker-text"
            style={{
              fontSize: 'clamp(2.5rem, 5.2vw, 4.4rem)',
              fontWeight: 900,
              letterSpacing: '0.09em',
              lineHeight: 1.02,
              color: '#f5f2eb',
              textShadow: '0 0 42px rgba(185, 28, 28, 0.35)',
            }}
          >
            DON’T
            <br />
            LOOK BACK
          </h1>
          <p
            className="font-display"
            style={{
              marginTop: '0.85rem',
              marginBottom: '2.4rem',
              fontSize: '0.9rem',
              letterSpacing: '0.26em',
              color: '#a19b92',
              textTransform: 'uppercase',
            }}
          >
            The AI That Hunts You
          </p>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'flex-start' }}>
            <button
              className="btn-horror"
              onClick={() => {
                audioEngine.unlock();
                startNewGame(true);
              }}
            >
              <Play size={14} color="#dc2626" /> New Game
            </button>
            <button
              className="btn-horror"
              disabled={!canContinue}
              onClick={() => {
                audioEngine.unlock();
                continueSavedGame();
              }}
            >
              Continue
            </button>
            <button
              className="btn-horror"
              onClick={() => {
                audioEngine.unlock();
                setSubPanel('mp');
              }}
            >
              <Users size={14} /> Multiplayer Co-op
            </button>
            <button className="btn-horror" onClick={() => setSubPanel('settings')}>
              <SettingsIcon size={14} /> Settings
            </button>
            <button className="btn-horror" onClick={() => setSubPanel('credits')}>
              <Award size={14} /> Credits
            </button>
            <button className="btn-horror" onClick={() => setPhase('exited')}>
              Exit
            </button>
          </nav>

          <div
            className="font-mono"
            style={{ marginTop: '2.6rem', fontSize: '0.64rem', color: '#68635c', letterSpacing: '0.1em' }}
          >
            HEADPHONES RECOMMENDED · ADAPTIVE AI ACTIVE · WEB AUDIO 3D
          </div>
        </div>
      ) : subPanel === 'mp' ? (
        <MultiplayerPanel onClose={() => setSubPanel('none')} />
      ) : subPanel === 'settings' ? (
        <SettingsPanel onClose={() => setSubPanel('none')} />
      ) : (
        <div
          className="glass-panel fade-in"
          style={{ width: '100%', maxWidth: '480px', padding: '1.8rem', borderTop: '2px solid #dc2626' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 className="font-display" style={{ fontSize: '1.1rem', letterSpacing: '0.18em' }}>CREDITS</h2>
            <button onClick={() => setSubPanel('none')} className="btn-outline" style={{ padding: '0.3rem 0.55rem' }}>
              <X size={15} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', fontSize: '0.82rem', lineHeight: 1.6, color: '#a19b92' }}>
            <p><strong style={{ color: '#ece8e1' }}>DON’T LOOK BACK: The AI That Hunts You</strong></p>
            <p>Built with React, TypeScript, Three.js, React Three Fiber, Zustand, Express, Socket.IO, and procedural Web Audio API synthesis.</p>
            <p>All textures, lighting, sounds, and AI behavior systems are original procedural implementations.</p>
            <p className="font-mono" style={{ fontSize: '0.7rem', color: '#68635c' }}>v1.0.0 · Blackwood Institute Build</p>
          </div>
        </div>
      )}
    </div>
  );
}
