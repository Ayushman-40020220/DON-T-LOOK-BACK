import { useEffect } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { HUD } from './components/HUD';
import { MainMenu } from './components/MainMenu';
import { PauseAndEndScreens } from './components/PauseAndEndScreens';
import { TerminalModal } from './components/TerminalModal';
import { networkClient } from './game/networkClient';
import { useGameStore } from './store/gameStore';

export function App() {
  useEffect(() => {
    // Support invite links with ?room=CODE
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      const store = useGameStore.getState();
      networkClient.joinRoom(roomParam, store.mp.playerName);
      store.pushNotification(`Joining co-op room ${roomParam.toUpperCase()}...`, 'info');
    }
  }, []);

  return (
    <main style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden', background: '#050507' }}>
      <GameCanvas />
      <div className="film-grain" />
      <div className="scanlines" />
      <MainMenu />
      <HUD />
      <TerminalModal />
      <PauseAndEndScreens />
    </main>
  );
}

export default App;
