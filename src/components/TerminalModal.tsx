import { useState } from 'react';
import { FileText, KeyRound, Package, Power, ShieldCheck, Skull, X } from 'lucide-react';
import { WORLD_ITEMS } from '../data/facilityMap';
import { EVIDENCE_DOCS, LAB_KEYPAD_CODE } from '../data/narrative';
import { audioEngine } from '../game/audioEngine';
import { useGameStore } from '../store/gameStore';

export function TerminalModal() {
  const phase = useGameStore((s) => s.phase);
  const activeTerminal = useGameStore((s) => s.activeTerminal);
  const activeDocId = useGameStore((s) => s.activeDocId);
  const closeOverlay = useGameStore((s) => s.closeOverlay);
  const flags = useGameStore((s) => s.flags);
  const inventory = useGameStore((s) => s.inventory);
  const collectedDocs = useGameStore((s) => s.collectedDocs);
  const completePowerRestore = useGameStore((s) => s.completePowerRestore);
  const completeSecurityArchive = useGameStore((s) => s.completeSecurityArchive);
  const completeLabUnlock = useGameStore((s) => s.completeLabUnlock);
  const chooseContainment = useGameStore((s) => s.chooseContainment);
  const triggerEscapeExtraction = useGameStore((s) => s.triggerEscapeExtraction);
  const openDocument = useGameStore((s) => s.openDocument);

  const [breakerSeq, setBreakerSeq] = useState<string[]>([]);
  const [breakerError, setBreakerError] = useState<string | null>(null);
  const [keypadVal, setKeypadVal] = useState('');
  const [keypadError, setKeypadError] = useState<string | null>(null);

  if (phase === 'inventory') {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 60,
          background: 'rgba(4,4,6,0.82)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
        }}
      >
        <div className="glass-panel fade-in" style={{ width: '100%', maxWidth: '680px', padding: '1.6rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
            <h2 className="font-display" style={{ fontSize: '1.15rem', letterSpacing: '0.18em', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Package size={18} color="#dc2626" /> INVENTORY & ARCHIVE
            </h2>
            <button onClick={closeOverlay} className="btn-outline" style={{ padding: '0.35rem 0.6rem' }}>
              <X size={15} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.2rem' }}>
            <div>
              <div className="font-mono" style={{ fontSize: '0.68rem', color: '#a19b92', letterSpacing: '0.14em', marginBottom: '0.6rem' }}>
                ITEMS CARRIED ({inventory.length})
              </div>
              {inventory.length === 0 ? (
                <p style={{ fontSize: '0.8rem', color: '#68635c' }}>Empty.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {inventory.map((id) => {
                    const def = WORLD_ITEMS.find((w) => w.id === id);
                    return (
                      <div key={id} style={{ padding: '0.55rem 0.7rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{def?.name ?? id}</div>
                        <div style={{ fontSize: '0.7rem', color: '#a19b92', marginTop: '0.15rem' }}>{def?.description}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <div className="font-mono" style={{ fontSize: '0.68rem', color: '#a19b92', letterSpacing: '0.14em', marginBottom: '0.6rem' }}>
                EVIDENCE LOGS ({collectedDocs.length}/6)
              </div>
              {collectedDocs.length === 0 ? (
                <p style={{ fontSize: '0.8rem', color: '#68635c' }}>No documents recovered yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {collectedDocs.map((docId) => {
                    const doc = EVIDENCE_DOCS[docId];
                    if (!doc) return null;
                    return (
                      <button
                        key={docId}
                        onClick={() => openDocument(docId)}
                        className="btn-outline"
                        style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '0.5rem 0.65rem' }}
                      >
                        <FileText size={13} color="#dc2626" />
                        <span style={{ fontSize: '0.74rem' }}>{doc.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'document' && activeDocId) {
    const doc = EVIDENCE_DOCS[activeDocId];
    if (!doc) return null;
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 60,
          background: 'rgba(4,4,6,0.85)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
        }}
      >
        <div
          className="glass-panel fade-in"
          style={{
            width: '100%',
            maxWidth: '540px',
            padding: '1.8rem',
            borderTop: '3px solid #dc2626',
          }}
        >
          <div className="font-mono" style={{ fontSize: '0.68rem', color: '#a19b92', letterSpacing: '0.14em' }}>
            {doc.date} · {doc.author}
          </div>
          <h2 className="font-display" style={{ fontSize: '1.2rem', letterSpacing: '0.12em', margin: '0.35rem 0 0.25rem' }}>
            {doc.title}
          </h2>
          <div style={{ fontSize: '0.78rem', color: '#a19b92', marginBottom: '1.2rem' }}>{doc.subtitle}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.9rem', lineHeight: 1.65, color: '#ece8e1' }}>
            {doc.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {doc.codeHint && (
            <div
              className="font-mono"
              style={{
                marginTop: '1.2rem',
                padding: '0.55rem 0.75rem',
                background: 'rgba(185, 28, 28, 0.14)',
                borderLeft: '2px solid #dc2626',
                fontSize: '0.75rem',
                color: '#fca5a5',
              }}
            >
              CLUE: {doc.codeHint}
            </div>
          )}
          <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={closeOverlay} className="btn-solid">
              Close Document
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase !== 'terminal' || !activeTerminal) return null;

  const handleBreaker = (sw: string) => {
    setBreakerError(null);
    const next = [...breakerSeq, sw];
    const target = ['B', 'A', 'C'];
    const idx = next.length - 1;
    if (next[idx] !== target[idx]) {
      audioEngine.playLockedDoor();
      setBreakerError(`Surge tripped! Correct startup order is B → A → C.`);
      setBreakerSeq([]);
      return;
    }
    audioEngine.playPickup();
    setBreakerSeq(next);
    if (next.length === 3) {
      audioEngine.playStinger('power_on');
      completePowerRestore();
      closeOverlay();
    }
  };

  const handleKeypadSubmit = () => {
    if (keypadVal === LAB_KEYPAD_CODE) {
      audioEngine.playPickup();
      completeLabUnlock();
      setKeypadVal('');
      setKeypadError(null);
      closeOverlay();
    } else {
      audioEngine.playLockedDoor();
      setKeypadError('ACCESS DENIED — Invalid 4-digit override sequence.');
      setKeypadVal('');
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(4,4,6,0.86)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
    >
      <div
        className="glass-panel fade-in"
        style={{
          width: '100%',
          maxWidth: '520px',
          padding: '1.75rem',
          borderTop: '2px solid #dc2626',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 className="font-display" style={{ fontSize: '1.05rem', letterSpacing: '0.16em' }}>
            {activeTerminal.label}
          </h2>
          <button onClick={closeOverlay} className="btn-outline" style={{ padding: '0.3rem 0.55rem' }}>
            <X size={15} />
          </button>
        </div>

        {/* 1. Generator Breakers Puzzle */}
        {activeTerminal.kind === 'generator_breakers' && (
          <div>
            {flags.power_restored ? (
              <div className="font-mono" style={{ color: '#4ade80', fontSize: '0.85rem', padding: '1rem 0' }}>
                ✓ Backup generator online. All security & research terminals powered.
              </div>
            ) : (
              <>
                <p style={{ fontSize: '0.84rem', color: '#a19b92', marginBottom: '1rem', lineHeight: 1.55 }}>
                  Energize the three turbine bus breakers in the proper load sequence to prevent a grid overload.
                  <br />
                  <span className="font-mono" style={{ color: '#fbbf24', fontSize: '0.75rem' }}>
                    Engineering label on casing: B → A → C
                  </span>
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                  {['A', 'B', 'C'].map((sw) => {
                    const active = breakerSeq.includes(sw);
                    return (
                      <button
                        key={sw}
                        disabled={active}
                        onClick={() => handleBreaker(sw)}
                        className="btn-outline"
                        style={{
                          flexDirection: 'column',
                          padding: '1.1rem 0.5rem',
                          borderColor: active ? '#22c55e' : undefined,
                          background: active ? 'rgba(22, 163, 74, 0.22)' : undefined,
                        }}
                      >
                        <Power size={20} color={active ? '#4ade80' : '#f59e0b'} />
                        <span className="font-mono" style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                          BREAKER {sw}
                        </span>
                        <span className="font-mono" style={{ fontSize: '0.62rem', color: active ? '#4ade80' : '#68635c' }}>
                          {active ? 'ONLINE' : 'OFFLINE'}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {breakerError && (
                  <div className="font-mono" style={{ color: '#f87171', fontSize: '0.74rem' }}>{breakerError}</div>
                )}
              </>
            )}
          </div>
        )}

        {/* 2. Security Archive Terminal */}
        {activeTerminal.kind === 'security_archive' && (
          <div>
            <p style={{ fontSize: '0.84rem', color: '#a19b92', marginBottom: '1rem', lineHeight: 1.55 }}>
              Blackwood Security Control Archive — Encrypted incident logs recovered from October 14.
            </p>
            <div
              className="font-mono"
              style={{
                background: 'rgba(0,0,0,0.55)',
                padding: '0.85rem',
                fontSize: '0.72rem',
                lineHeight: 1.65,
                color: '#7dd3fc',
                marginBottom: '1.2rem',
                border: '1px solid rgba(56,189,248,0.28)',
              }}
            >
              &gt; SUBJECT 09: Behavioral profile synced.
              <br />
              &gt; OBSERVER BREACH: 03:17:50 UTC.
              <br />
              &gt; RESEARCH LAB OVERRIDE CODE: <strong style={{ color: '#fff' }}>0472</strong>
            </div>
            <button
              onClick={() => {
                audioEngine.playPickup();
                completeSecurityArchive();
                closeOverlay();
              }}
              className="btn-solid"
              style={{ width: '100%' }}
            >
              <ShieldCheck size={15} /> Download Experimental Records
            </button>
          </div>
        )}

        {/* 3. Research Lab Keypad */}
        {activeTerminal.kind === 'lab_keypad' && (
          <div>
            {flags.lab_unlocked ? (
              <div className="font-mono" style={{ color: '#4ade80', fontSize: '0.85rem' }}>
                ✓ Secret Experimental Chamber blast door unlocked.
              </div>
            ) : (
              <>
                <p style={{ fontSize: '0.82rem', color: '#a19b92', marginBottom: '0.85rem' }}>
                  Enter the 4-digit override code to unseal the Secret Experimental Chamber.
                </p>
                <div
                  className="font-mono"
                  style={{
                    textAlign: 'center',
                    fontSize: '1.65rem',
                    letterSpacing: '0.45em',
                    padding: '0.7rem',
                    background: '#050507',
                    border: '1px solid rgba(255,255,255,0.16)',
                    marginBottom: '0.85rem',
                    color: keypadVal ? '#fff' : '#3f3f46',
                  }}
                >
                  {keypadVal.padEnd(4, '_')}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem', marginBottom: '0.7rem' }}>
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'].map((k) => (
                    <button
                      key={k}
                      onClick={() => {
                        setKeypadError(null);
                        if (k === 'CLR') setKeypadVal('');
                        else if (k === 'OK') handleKeypadSubmit();
                        else if (keypadVal.length < 4) setKeypadVal((v) => v + k);
                      }}
                      className={k === 'OK' ? 'btn-solid' : 'btn-outline'}
                      style={{ padding: '0.75rem', fontSize: '0.9rem' }}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                {keypadError && (
                  <div className="font-mono" style={{ color: '#f87171', fontSize: '0.72rem' }}>{keypadError}</div>
                )}
              </>
            )}
          </div>
        )}

        {/* 4. Containment Core Final Decision */}
        {activeTerminal.kind === 'containment_core' && (
          <div>
            <p style={{ fontSize: '0.86rem', color: '#ece8e1', marginBottom: '1.1rem', lineHeight: 1.6 }}>
              The pulsing neural lattice of <strong>THE OBSERVER</strong> reacts to your presence. Choose how this ends before the Emergency Exit opens:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <button
                onClick={() => chooseContainment('purge')}
                className="btn-outline"
                style={{ justifyContent: 'flex-start', padding: '0.85rem 1rem', borderColor: 'rgba(22,163,74,0.45)' }}
              >
                <Power size={16} color="#4ade80" />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 600, color: '#86efac' }}>PURGE THE SIGNAL</div>
                  <div style={{ fontSize: '0.7rem', color: '#a19b92' }}>Thermal shutdown of The Observer & unlock exit (Ending A)</div>
                </div>
              </button>
              <button
                onClick={() => chooseContainment('extract')}
                className="btn-outline"
                style={{ justifyContent: 'flex-start', padding: '0.85rem 1rem', borderColor: 'rgba(217,119,6,0.45)' }}
              >
                <KeyRound size={16} color="#fbbf24" />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 600, color: '#fde68a' }}>EXTRACT EVIDENCE & FLEE</div>
                  <div style={{ fontSize: '0.7rem', color: '#a19b92' }}>Preserve records for disclosure (Ending B/C based on evidence)</div>
                </div>
              </button>
              <button
                onClick={() => chooseContainment('assimilate')}
                className="btn-outline"
                style={{ justifyContent: 'flex-start', padding: '0.85rem 1rem', borderColor: 'rgba(220,38,38,0.55)' }}
              >
                <Skull size={16} color="#f87171" />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 600, color: '#fca5a5' }}>SYNCHRONIZE (SUBJECT 09)</div>
                  <div style={{ fontSize: '0.7rem', color: '#a19b92' }}>Remain inside the perception lattice (Hidden Ending D)</div>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* 5. Extraction Lift Override */}
        {activeTerminal.kind === 'escape_override' && (
          <div>
            <p style={{ fontSize: '0.85rem', color: '#a19b92', marginBottom: '1.1rem', lineHeight: 1.6 }}>
              Surface Extraction Lift ready. Engage emergency ascent to escape Blackwood Institute permanently.
            </p>
            <button onClick={triggerEscapeExtraction} className="btn-solid" style={{ width: '100%', background: '#15803d' }}>
              ACTIVATE EXTRACTION LIFT
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
