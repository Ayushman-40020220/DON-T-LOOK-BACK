import { useState } from 'react';
import { Check, Copy, LogOut, Radio, Send, Users, X } from 'lucide-react';
import { networkClient } from '../game/networkClient';
import { useGameStore } from '../store/gameStore';

export function MultiplayerPanel({ onClose }: { onClose: () => void }) {
  const mp = useGameStore((s) => s.mp);
  const updateMP = useGameStore((s) => s.updateMP);
  const startNewGame = useGameStore((s) => s.startNewGame);

  const [joinCode, setJoinCode] = useState('');
  const [chatMsg, setChatMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const shareLink =
    typeof window !== 'undefined' && mp.roomCode
      ? `${window.location.origin}?room=${mp.roomCode}`
      : '';

  const copyInvite = async () => {
    if (!shareLink) return;
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="glass-panel fade-in"
      style={{ width: '100%', maxWidth: '560px', padding: '1.65rem', borderTop: '2px solid #dc2626' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="font-display" style={{ fontSize: '1.1rem', letterSpacing: '0.18em', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Users size={18} color="#dc2626" /> CO-OP MULTIPLAYER (2–4 PLAYERS)
        </h2>
        <button onClick={onClose} className="btn-outline" style={{ padding: '0.3rem 0.55rem' }}>
          <X size={15} />
        </button>
      </div>

      {/* Status Bar */}
      <div
        className="font-mono"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          fontSize: '0.68rem',
          padding: '0.45rem 0.7rem',
          marginBottom: '1rem',
          background: mp.connected ? 'rgba(20, 83, 45, 0.35)' : 'rgba(120, 53, 15, 0.35)',
          border: `1px solid ${mp.connected ? 'rgba(34,197,94,0.4)' : 'rgba(245,158,11,0.4)'}`,
          color: mp.connected ? '#86efac' : '#fde68a',
        }}
      >
        <Radio size={12} />
        {mp.statusMessage ?? 'Create or join a private room. Requires `npm run server` running locally.'}
      </div>

      {!mp.inLobby ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div>
            <label className="font-mono" style={{ fontSize: '0.66rem', color: '#a19b92', letterSpacing: '0.12em' }}>
              CALLSIGN
            </label>
            <input
              value={mp.playerName}
              onChange={(e) => updateMP({ playerName: e.target.value })}
              maxLength={18}
              style={{ width: '100%', padding: '0.55rem 0.7rem', marginTop: '0.25rem', fontSize: '0.84rem' }}
            />
          </div>

          <button
            onClick={() => networkClient.createRoom(mp.playerName)}
            className="btn-solid"
            style={{ width: '100%' }}
          >
            Create Private Room
          </button>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="ENTER ROOM CODE (e.g. BLK4X9)"
              maxLength={8}
              style={{ flex: 1, padding: '0.55rem 0.7rem', fontSize: '0.82rem', letterSpacing: '0.12em' }}
            />
            <button
              onClick={() => networkClient.joinRoom(joinCode, mp.playerName)}
              disabled={!joinCode.trim()}
              className="btn-outline"
            >
              Join
            </button>
          </div>
          <p style={{ fontSize: '0.72rem', color: '#68635c', lineHeight: 1.5 }}>
            Authoritative Socket.IO server synchronizes players, doors, items, chat, revives, and room state. Start the backend server with <code className="font-mono">npm run server</code>.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.7rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div>
              <div className="font-mono" style={{ fontSize: '0.62rem', color: '#a19b92' }}>ROOM CODE</div>
              <div className="font-mono" style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '0.2em', color: '#fff' }}>
                {mp.roomCode}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button onClick={copyInvite} className="btn-outline" style={{ fontSize: '0.7rem' }}>
                {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'Copied' : 'Invite Link'}
              </button>
              <button onClick={() => networkClient.leaveRoom()} className="btn-outline" style={{ fontSize: '0.7rem' }}>
                <LogOut size={13} /> Leave
              </button>
            </div>
          </div>

          <div>
            <div className="font-mono" style={{ fontSize: '0.64rem', color: '#a19b92', marginBottom: '0.35rem' }}>
              SQUAD ({mp.players.length}/4)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              {mp.players.map((p) => (
                <div
                  key={p.id}
                  className="font-mono"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.4rem 0.65rem', background: 'rgba(255,255,255,0.03)', fontSize: '0.74rem' }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: p.color }} />
                    {p.name}
                  </span>
                  <span style={{ color: '#68635c' }}>{p.id === mp.playerId ? 'YOU' : 'READY'}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Lobby Chat */}
          <div style={{ background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.08)', padding: '0.55rem' }}>
            <div style={{ height: '90px', overflowY: 'auto', fontSize: '0.7rem', marginBottom: '0.4rem' }}>
              {mp.chat.map((m) => (
                <div key={m.id} className="font-mono" style={{ marginBottom: '0.2rem', color: m.system ? '#fbbf24' : '#e5e2dc' }}>
                  {!m.system && <span style={{ color: '#f87171' }}>{m.sender}: </span>}
                  {m.text}
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (chatMsg.trim()) {
                  networkClient.sendChat(chatMsg);
                  setChatMsg('');
                }
              }}
              style={{ display: 'flex', gap: '0.35rem' }}
            >
              <input
                value={chatMsg}
                onChange={(e) => setChatMsg(e.target.value)}
                placeholder="Type message..."
                style={{ flex: 1, fontSize: '0.72rem', padding: '0.35rem 0.5rem' }}
              />
              <button type="submit" className="btn-outline" style={{ padding: '0.35rem 0.6rem' }}>
                <Send size={12} />
              </button>
            </form>
          </div>

          <button
            onClick={() => {
              startNewGame(true);
              onClose();
            }}
            className="btn-solid"
            style={{ width: '100%' }}
          >
            Deploy Into Blackwood Institute
          </button>
        </div>
      )}
    </div>
  );
}
