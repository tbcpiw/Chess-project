// filepath: src/services/websocketService.ts
import type { Move, Square, Piece, Color, GameStatus } from '../types/chess';

export interface GameRoom {
  id: string;
  hostId: string;
  hostName: string;
  guestId?: string;
  guestName?: string;
  board: (Piece | null)[][];
  currentTurn: Color;
  gameStatus: GameStatus;
  moveHistory: string[];
  createdAt: Date;
}

export interface MultiplayerMove {
  gameId: string;
  playerId: string;
  move: Move;
  timestamp: Date;
}

export interface Player {
  id: string;
  name: string;
  rating?: number;
  city?: string;
  isPremium?: boolean;
}

export interface EmojiMessage {
  gameId: string;
  playerId: string;
  emoji: string;
  timestamp: Date;
}

class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private messageHandlers: Map<string, (data: any) => void> = new Map();
  private currentGameId: string | null = null;


  connect(url?: string) {
    const defaultUrl = window.location.hostname === 'localhost'
      ? 'ws://localhost:8080'
      : `wss://${window.location.host}`;
    
    const wsUrl = url || defaultUrl;
    
    try {
      this.ws = new WebSocket(wsUrl);
      this.setupEventListeners();
    } catch (error) {
      console.error('WebSocket connection failed:', error);
      this.handleReconnect();
    }
  }
  private setupEventListeners() {
    if (!this.ws) return;

    this.ws.onopen = () => {
      console.log('WebSocket connected');
      this.reconnectAttempts = 0;
      this.sendMessage('connect', { playerId: this.getPlayerId() });
    };

    this.ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        const handler = this.messageHandlers.get(message.type);
        if (handler) {
          handler(message.data);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    this.ws.onclose = () => {
      console.log('WebSocket disconnected');
      this.handleReconnect();
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  private handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      setTimeout(() => {
        this.connect();
      }, this.reconnectDelay * this.reconnectAttempts);
    }
  }

  private getPlayerId(): string {
    let playerId = sessionStorage.getItem('chessPlayerId');
    if (!playerId) {
      playerId = 'player_' + Math.random().toString(36).substr(2, 9);
      sessionStorage.setItem('chessPlayerId', playerId);
    }
    return playerId;
  }

  sendMessage(type: string, data: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, data }));
    } else {
      console.warn('WebSocket not connected, message not sent:', type);
    }
  }

  // Game room operations
  createRoom(playerName: string, isPrivate: boolean = false) {
    this.sendMessage('createRoom', {
      playerId: this.getPlayerId(),
      playerName,
      isPrivate
    });
  }

  joinRoom(roomId: string, playerName: string) {
    this.sendMessage('joinRoom', {
      roomId,
      playerId: this.getPlayerId(),
      playerName
    });
  }

  leaveRoom() {
    if (this.currentGameId) {
      this.sendMessage('leaveRoom', {
        gameId: this.currentGameId,
        playerId: this.getPlayerId()
      });
      this.currentGameId = null;
    }
  }

  makeMove(move: Move) {
    if (this.currentGameId) {
      this.sendMessage('makeMove', {
        gameId: this.currentGameId,
        playerId: this.getPlayerId(),
        move
      });
    }
  }

  sendEmoji(emoji: string) {
    if (!this.currentGameId) {
      console.warn('Cannot send emoji: no active game ID');
      return false;
    }
    
    if (!this.isConnected()) {
      console.warn('Cannot send emoji: WebSocket not connected');
      return false;
    }
    
    this.sendMessage('sendEmoji', {
      gameId: this.currentGameId,
      playerId: this.getPlayerId(),
      emoji,
      timestamp: new Date()
    });
    console.log('Emoji sent:', emoji);
    return true;
  }

  getAvailableRooms() {
    this.sendMessage('getRooms', {});
  }

  // Event handlers
  onRoomCreated(handler: (room: GameRoom) => void) {
    this.messageHandlers.set('roomCreated', handler);
  }

  onRoomsUpdate(handler: (rooms: GameRoom[]) => void) {
    this.messageHandlers.set('roomsUpdate', handler);
  }

  onGameStart(handler: (gameData: { gameId: string; opponent: Player; color: Color }) => void) {
    this.messageHandlers.set('gameStart', handler);
  }

  onMoveUpdate(handler: (move: Move) => void) {
    this.messageHandlers.set('moveUpdate', handler);
  }

  onGameEnd(handler: (result: { winner: Color; reason: string }) => void) {
    this.messageHandlers.set('gameEnd', handler);
  }

  onPlayerJoined(handler: (player: Player) => void) {
    this.messageHandlers.set('playerJoined', handler);
  }

  onPlayerLeft(handler: () => void) {
    this.messageHandlers.set('playerLeft', handler);
  }

  onEmojiReceived(handler: (emojiData: EmojiMessage) => void) {
    this.messageHandlers.set('emojiReceived', handler);
  }

  onError(handler: (error: string) => void) {
    this.messageHandlers.set('error', handler);
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  setCurrentGameId(gameId: string) {
    this.currentGameId = gameId;
  }
}

export const websocketService = new WebSocketService();
