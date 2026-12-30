import { io, type Socket } from 'socket.io-client';
import { useGameStore } from '../store/gameStore';
import type { ChatMessage, RemotePlayer } from '../types/game';

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ||
  (typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? window.location.origin
    : typeof window !== 'undefined' && window.location.port === '3001'
      ? window.location.origin
      : 'http://localhost:3001');

class NetworkClient {
  private socket: Socket | null = null;

  public connect(): void {
    if (this.socket?.connected) return;
    if (this.socket) {
      this.socket.connect();
      return;
    }

    const store = useGameStore.getState();
    store.updateMP({ statusMessage: 'Connecting to co-op server...' });

    this.socket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
      timeout: 3500,
      reconnectionAttempts: 2,
    });

    this.socket.on('connect', () => {
      useGameStore.getState().updateMP({
        connected: true,
        serverAvailable: true,
        playerId: this.socket?.id ?? null,
        statusMessage: 'Connected to Blackwood Relay.',
      });
    });

    this.socket.on('connect_error', () => {
      useGameStore.getState().updateMP({
        connected: false,
        serverAvailable: false,
        statusMessage: 'Multiplayer server offline. Run `npm run server` to enable co-op.',
      });
    });

    this.socket.on('disconnect', () => {
      useGameStore.getState().updateMP({
        connected: false,
        statusMessage: 'Disconnected from relay.',
      });
    });

    this.socket.on('room:update', (payload: { roomCode: string; hostId: string; players: RemotePlayer[] }) => {
      const s = useGameStore.getState();
      s.updateMP({
        roomCode: payload.roomCode,
        isHost: payload.hostId === s.mp.playerId,
        inLobby: true,
        players: payload.players,
      });
    });

    this.socket.on('chat:message', (msg: ChatMessage) => {
      useGameStore.getState().addChatMessage(msg);
    });

    this.socket.on('world:door', (payload: { doorId: string; open: boolean; unlocked?: boolean }) => {
      useGameStore.getState().applyNetworkDoorState(payload.doorId, payload.open, payload.unlocked);
    });

    this.socket.on('world:item', (payload: { itemId: string }) => {
      useGameStore.getState().applyNetworkItemPickup(payload.itemId);
    });

    this.socket.on('player:revived', (payload: { targetId: string }) => {
      const s = useGameStore.getState();
      if (payload.targetId === s.mp.playerId) {
        s.pushNotification('A teammate revived you!', 'success');
      }
    });
  }

  public createRoom(playerName: string): void {
    this.connect();
    this.socket?.emit('room:create', { name: playerName });
  }

  public joinRoom(roomCode: string, playerName: string): void {
    this.connect();
    this.socket?.emit('room:join', { roomCode: roomCode.trim().toUpperCase(), name: playerName });
  }

  public leaveRoom(): void {
    this.socket?.emit('room:leave');
    useGameStore.getState().updateMP({
      roomCode: null,
      inLobby: false,
      isHost: false,
      players: [],
      chat: [],
    });
  }

  public sendChat(text: string): void {
    if (!text.trim()) return;
    this.socket?.emit('chat:send', { text: text.trim() });
  }

  public emitPlayerState(state: Omit<RemotePlayer, 'id' | 'name' | 'color'>): void {
    this.socket?.emit('player:state', state);
  }

  public emitToggleDoor(doorId: string, open: boolean, unlocked?: boolean): void {
    this.socket?.emit('world:door', { doorId, open, unlocked });
  }

  public emitPickupItem(itemId: string): void {
    this.socket?.emit('world:item', { itemId });
  }

  public emitRevive(targetId: string): void {
    this.socket?.emit('player:revive', { targetId });
  }
}

export const networkClient = new NetworkClient();
