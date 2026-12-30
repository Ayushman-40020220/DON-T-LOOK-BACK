import { useState } from 'react';
import { Battery, Eye, Flashlight, Heart, HelpCircle, Lock, Send, ShieldAlert } from 'lucide-react';
import { getZoneById } from '../data/facilityMap';
import { CONTROL_GUIDE, MISSIONS } from '../data/narrative';
import { networkClient } from '../game/networkClient';
import { useGameStore } from '../store/gameStore';

export function HUD() {
  const phase = useGameStore((s) => s.phase);
  const health = useGameStore((s) => s.health);
  const stamina = useGameStore((s) => s.stamina);
  const hasFlashlight = useGameStore((s) => s.hasFlashlight);
  const flashlightOn = useGameStore((s) => s.flashlightOn);
  const flashlightBattery = useGameStore((s) => s.flashlightBattery);
  const crouching = useGameStore((s) => s.crouching);
  const sprinting = useGameStore((s) => s.sprinting);
  const hidingLockerId = useGameStore((s) => s.hidingLockerId);
  const currentZoneId = useGameStore((s) => s.currentZoneId);
  const missionIndex = useGameStore((s) => s.missionIndex);
  const interactionPrompt = useGameStore((s) => s.interactionPrompt);
  const showControlGuide = useGameStore((s) => s.showControlGuide);
  const toggleControlGuide = useGameStore((s) => s.toggleControlGuide);
  const notifications = useGameStore((s) => s.notifications);
  const fearLevel = useGameStore((s) => s.fearLevel);
  const glitchIntensity = useGameStore((s) => s.glitchIntensity);
  const whisperText = useGameStore((s) => s.whisperText);
  const damageFlashNonce = useGameStore((s) => s.damageFlashNonce);
  const observerState = useGameStore((s) => s.observerTelemetry.state);
  const mp = useGameStore((s) => s.mp);
  const escapeCountdown = useGameStore((s) => s.escapeCountdown);

  const [chatText, setChatText] = useState('');

  if (phase !== 'playing') return null;

  const mission = MISSIONS[Math.min(missionIndex, MISSIONS.length - 1)];
  const zone = getZoneById(currentZoneId);
  const vignetteStrength = Math.min(0.92, 0.36 + fearLevel * 0.56);

  return (
    <div style={{ pointerEvents: 'none', position: 'fixed', inset: 0, zIndex: 25 }}>
      {/* Locker Slats Overlay when hiding */}
      {hidingLockerId && <div className="locker-overlay" />}

      {/* Fear Vignette & Red Distortion */}
      <div
        className={`fear-vignette ${fearLevel > 0.45 ? 'fear-pulse' : ''}`}
        style={{
          opacity: vignetteStrength,
          background:
            observerState === 'HUNT'
              ? `radial-gradient(circle, transparent 42%, rgba(127, 29, 29, ${0.42 + glitchIntensity * 0.35}) 100%)`
              : `radial-gradient(circle, transparent 52%, rgba(0, 0, 0, ${0.65 + fearLevel * 0.25}) 100%)`,
        }}
      />

      {/* Damage Flash */}
      {damageFlashNonce > 0 && <div key={damageFlashNonce} className="damage-flash" />}

      {/* Center Crosshair */}
      {!hidingLockerId && (
        <div
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '5px',
            height: '5px',
            borderRadius: '50%',
            background: interactionPrompt ? '#f87171' : 'rgba(236, 232, 225, 0.55)',
            boxShadow: interactionPrompt ? '0 0 12px rgba(248, 113, 113, 0.9)' : 'none',
            transition: 'all 0.15s ease',
          }}
        />
      )}

      {/* Top-Left: Location & Mission Tracker */}
      <div style={{ position: 'fixed', top: '1.25rem', left: '1.35rem', maxWidth: '340px' }}>
        <div
          className="font-mono"
          style={{
            fontSize: '0.68rem',
            letterSpacing: '0.18em',
            color: '#a19b92',
            textTransform: 'uppercase',
            marginBottom: '0.25rem',
          }}
        >
          {zone.name}
        </div>
        <div
          className="glass-panel"
          style={{
            padding: '0.7rem 0.95rem',
            borderLeft: '2px solid #dc2626',
          }}
        >
          <div
            className="font-display"
            style={{ fontSize: '0.72rem', letterSpacing: '0.16em', color: '#dc2626', marginBottom: '0.2rem' }}
          >
            MISSION {mission.number} · {mission.title}
          </div>
          <div style={{ fontSize: '0.82rem', color: '#ece8e1', lineHeight: 1.4 }}>
            {mission.objective}
          </div>
        </div>
      </div>

      {/* Top-Right: Status Indicators & Compact Control Guide */}
      <div
        style={{
          position: 'fixed',
          top: '1.25rem',
          right: '1.35rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '0.55rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {observerState === 'HUNT' && (
            <div
              className="font-mono flicker-text"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.65rem',
                background: 'rgba(127, 29, 29, 0.78)',
                border: '1px solid rgba(248,113,113,0.5)',
                fontSize: '0.7rem',
                letterSpacing: '0.14em',
              }}
            >
              <Eye size={13} /> HUNTED
            </div>
          )}

          {mp.inLobby && mp.roomCode && (
            <div
              className="font-mono"
              style={{
                padding: '0.35rem 0.65rem',
                background: 'rgba(15, 23, 42, 0.78)',
                border: '1px solid rgba(56,189,248,0.4)',
                fontSize: '0.68rem',
                letterSpacing: '0.1em',
                color: '#7dd3fc',
              }}
            >
              CO-OP {mp.roomCode} ({mp.players.length})
            </div>
          )}

          <button
            onClick={toggleControlGuide}
            className="glass-panel font-mono"
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.35rem 0.65rem',
              fontSize: '0.68rem',
              color: '#a19b92',
            }}
          >
            <HelpCircle size={13} /> [H] Controls
          </button>
        </div>

        {showControlGuide && (
          <div
            className="glass-panel font-mono"
            style={{
              padding: '0.65rem 0.85rem',
              fontSize: '0.66rem',
              lineHeight: 1.55,
              color: '#a19b92',
              minWidth: '215px',
            }}
          >
            {CONTROL_GUIDE.slice(0, 7).map((item) => (
              <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                <span style={{ color: '#ece8e1', fontWeight: 600 }}>{item.key}</span>
                <span style={{ opacity: 0.85 }}>{item.action.split('(')[0]}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Center Whisper / Extraction Countdown */}
      {whisperText && (
        <div
          className="font-display fade-in"
          style={{
            position: 'fixed',
            top: '26%',
            left: '50%',
            transform: 'translateX(-50%)',
            fontSize: '1.15rem',
            letterSpacing: '0.26em',
            color: 'rgba(239, 68, 68, 0.88)',
            textShadow: '0 0 22px rgba(220, 38, 38, 0.7)',
            textTransform: 'uppercase',
            textAlign: 'center',
          }}
        >
          “{whisperText}”
        </div>
      )}

      {escapeCountdown !== null && (
        <div
          className="font-mono fade-in"
          style={{
            position: 'fixed',
            top: '16%',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '0.5rem 1.2rem',
            background: 'rgba(20, 83, 45, 0.82)',
            border: '1px solid #22c55e',
            fontSize: '0.9rem',
            letterSpacing: '0.18em',
            color: '#dcfce7',
          }}
        >
          EXTRACTION IN {escapeCountdown.toFixed(1)}s
        </div>
      )}

      {/* Notifications Stack (bottom-center above edge so it never overlaps top controls on narrow viewports) */}
      <div
        style={{
          position: 'fixed',
          bottom: '1.35rem',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
          alignItems: 'center',
          maxWidth: 'calc(100vw - 320px)',
        }}
      >
        {notifications.map((n) => (
          <div
            key={n.id}
            className="fade-in font-mono"
            style={{
              padding: '0.45rem 0.95rem',
              fontSize: '0.72rem',
              letterSpacing: '0.08em',
              background:
                n.tone === 'danger' ? 'rgba(127, 29, 29, 0.88)' :
                n.tone === 'warning' ? 'rgba(120, 53, 15, 0.88)' :
                n.tone === 'success' ? 'rgba(20, 83, 45, 0.88)' :
                'rgba(15, 15, 20, 0.86)',
              border: `1px solid ${
                n.tone === 'danger' ? '#ef4444' :
                n.tone === 'warning' ? '#f59e0b' :
                n.tone === 'success' ? '#22c55e' :
                'rgba(255,255,255,0.18)'
              }`,
              color: '#f8fafc',
            }}
          >
            {n.text}
          </div>
        ))}
      </div>

      {/* Bottom-Center Contextual Interaction Prompt */}
      {interactionPrompt && (
        <div
          className="fade-in glass-panel"
          style={{
            position: 'fixed',
            bottom: '22%',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '0.55rem 1.05rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.7rem',
            borderColor: interactionPrompt.locked ? 'rgba(239,68,68,0.55)' : 'rgba(255,255,255,0.22)',
          }}
        >
          <span
            className="font-mono"
            style={{
              width: '24px',
              height: '24px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: interactionPrompt.locked ? '#7f1d1d' : '#dc2626',
              color: '#fff',
              fontSize: '0.75rem',
              fontWeight: 700,
            }}
          >
            {interactionPrompt.keyHint ?? 'E'}
          </span>
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#ece8e1', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              {interactionPrompt.locked && <Lock size={12} color="#f87171" />}
              {interactionPrompt.label}
            </div>
            {interactionPrompt.sublabel && (
              <div className="font-mono" style={{ fontSize: '0.62rem', color: '#a19b92', letterSpacing: '0.1em' }}>
                {interactionPrompt.sublabel}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom-Left: Vitals & Flashlight */}
      <div
        className="glass-panel"
        style={{
          position: 'fixed',
          bottom: '1.25rem',
          left: '1.35rem',
          padding: '0.75rem 0.95rem',
          minWidth: '225px',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
        }}
      >
        {/* Health */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <Heart size={13} color={health < 35 ? '#ef4444' : '#ece8e1'} />
          <div style={{ flex: 1, height: '5px', background: 'rgba(255,255,255,0.1)' }}>
            <div
              style={{
                width: `${health}%`,
                height: '100%',
                background: health < 35 ? '#dc2626' : '#e5e2dc',
                transition: 'width 0.2s ease',
              }}
            />
          </div>
          <span className="font-mono" style={{ fontSize: '0.68rem', width: '28px', textAlign: 'right' }}>
            {Math.round(health)}
          </span>
        </div>

        {/* Stamina */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <ShieldAlert size={13} color={sprinting ? '#fbbf24' : '#a19b92'} />
          <div style={{ flex: 1, height: '4px', background: 'rgba(255,255,255,0.08)' }}>
            <div
              style={{
                width: `${stamina}%`,
                height: '100%',
                background: '#d97706',
                transition: 'width 0.1s linear',
              }}
            />
          </div>
          <span className="font-mono" style={{ fontSize: '0.64rem', color: '#a19b92', width: '28px', textAlign: 'right' }}>
            {Math.round(stamina)}
          </span>
        </div>

        {/* Flashlight & Posture */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.15rem' }}>
          <div className="font-mono" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.66rem', color: flashlightOn ? '#fde047' : '#68635c' }}>
            <Flashlight size={12} />
            {hasFlashlight ? (
              <>
                <Battery size={12} />
                {Math.round(flashlightBattery)}% {flashlightOn ? 'ON' : 'OFF'}
              </>
            ) : (
              'NO LIGHT'
            )}
          </div>
          <div className="font-mono" style={{ fontSize: '0.62rem', letterSpacing: '0.12em', color: '#a19b92' }}>
            {hidingLockerId ? 'HIDDEN' : crouching ? 'CROUCH' : sprinting ? 'SPRINT' : 'WALK'}
          </div>
        </div>
      </div>

      {/* Bottom-Right: Co-op Chat (only in active room) */}
      {mp.inLobby && (
        <div
          className="glass-panel"
          style={{
            pointerEvents: 'auto',
            position: 'fixed',
            bottom: '1.25rem',
            right: '1.35rem',
            width: '270px',
            padding: '0.55rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem',
          }}
        >
          <div style={{ maxHeight: '110px', overflowY: 'auto', fontSize: '0.68rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            {mp.chat.slice(-6).map((m) => (
              <div key={m.id} className="font-mono" style={{ color: m.system ? '#fbbf24' : '#e5e2dc' }}>
                {!m.system && <span style={{ color: '#f87171' }}>{m.sender}: </span>}
                {m.text}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (chatText.trim()) {
                networkClient.sendChat(chatText);
                setChatText('');
              }
            }}
            style={{ display: 'flex', gap: '0.3rem' }}
          >
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Say to team..."
              style={{ flex: 1, fontSize: '0.68rem', padding: '0.3rem 0.45rem' }}
            />
            <button type="submit" className="btn-outline" style={{ padding: '0.3rem 0.5rem' }}>
              <Send size={11} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
