// filepath: src/components/MultiplayerLobby.tsx
import React, { useState, useEffect } from 'react';
import { websocketService, type GameRoom, type Player } from '../services/websocketService';
import type { Color } from '../types/chess';
import './MultiplayerLobby.css';

interface MultiplayerLobbyProps {
  isVisible: boolean;
  onGameStart: (gameData: { gameId: string; opponent: Player; color: Color }) => void;
  onBack: () => void;
}

const MultiplayerLobby: React.FC<MultiplayerLobbyProps> = ({ isVisible, onGameStart, onBack }) => {
  const [playerName, setPlayerName] = useState('');
  const [availableRooms, setAvailableRooms] = useState<GameRoom[]>([]);
  const [currentRoom, setCurrentRoom] = useState<GameRoom | null>(null);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [error, setError] = useState('');

  useEffect(() => {
    // Connect to WebSocket
    setConnectionStatus('connecting');
    websocketService.connect();

    // Setup event handlers
    websocketService.onRoomCreated((room) => {
      setCurrentRoom(room);
      setIsCreatingRoom(false);
      setIsConnecting(false);
    });

    websocketService.onRoomsUpdate((rooms) => {
      setAvailableRooms(rooms);
    });

    websocketService.onGameStart((gameData) => {
      onGameStart(gameData);
    });

    websocketService.onPlayerJoined((player) => {
      if (currentRoom) {
        setCurrentRoom(prev => prev ? {
          ...prev,
          guestId: player.id,
          guestName: player.name
        } : null);
      }
    });

    websocketService.onPlayerLeft(() => {
      if (currentRoom) {
        setCurrentRoom(prev => prev ? {
          ...prev,
          guestId: undefined,
          guestName: undefined
        } : null);
      }
    });

    websocketService.onError((errorMessage) => {
      setError(errorMessage);
    });

    // Check connection status
    const checkConnection = setInterval(() => {
      setConnectionStatus(websocketService.isConnected() ? 'connected' : 'disconnected');
    }, 1000);

    return () => {
      clearInterval(checkConnection);
      websocketService.leaveRoom();
    };
  }, [onGameStart, currentRoom]);

  useEffect(() => {
    if (connectionStatus === 'connected') {
      websocketService.getAvailableRooms();
    }
  }, [connectionStatus]);

  const handleCreateRoom = () => {
    if (!playerName.trim()) {
      setError('Please enter your name');
      return;
    }

    setIsCreatingRoom(true);
    setError('');
    websocketService.createRoom(playerName.trim());
  };

  const handleJoinRoom = (room: GameRoom) => {
    if (!playerName.trim()) {
      setError('Please enter your name');
      return;
    }

    setIsConnecting(true);
    setError('');
    websocketService.joinRoom(room.id, playerName.trim());
    setCurrentRoom(room);
  };

  const handleLeaveRoom = () => {
    websocketService.leaveRoom();
    setCurrentRoom(null);
    setIsConnecting(false);
  };

  const handleShareRoom = () => {
    if (currentRoom) {
      const roomUrl = `${window.location.origin}?room=${currentRoom.id}`;
      navigator.clipboard.writeText(roomUrl).then(() => {
        setError('Room link copied to clipboard!');
        setTimeout(() => setError(''), 3000);
      });
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  if (!isVisible) return null;

  return (
    <div className="multiplayer-lobby">
      {currentRoom ? (
        <div>
          <div className="lobby-header">
            <h2>Game Room</h2>
            <button className="back-btn" onClick={handleLeaveRoom}>Leave Room</button>
          </div>

          <div className="room-info">
            <div className="room-details">
              <h3>Room ID: {currentRoom.id}</h3>
              <p>Created by: {currentRoom.hostName}</p>
              <p>Waiting for opponent...</p>
            </div>

            <div className="room-actions">
              <button className="share-btn" onClick={handleShareRoom}>
                Share Room Link
              </button>
            </div>
          </div>

          <div className="players-section">
            <div className="player-card host">
              <div className="player-avatar">H</div>
              <div className="player-info">
                <h4>{currentRoom.hostName}</h4>
                <p>Host • White pieces</p>
              </div>
            </div>

            <div className="vs-divider">VS</div>

            {currentRoom.guestName ? (
              <div className="player-card guest">
                <div className="player-avatar">G</div>
                <div className="player-info">
                  <h4>{currentRoom.guestName}</h4>
                  <p>Guest • Black pieces</p>
                </div>
              </div>
            ) : (
              <div className="player-card waiting">
                <div className="player-avatar">?</div>
                <div className="player-info">
                  <h4>Waiting for player...</h4>
                  <p>Share the room link to invite</p>
                </div>
              </div>
            )}
          </div>

          {error && <div className="error-message">{error}</div>}
        </div>
      ) : (
        <div>
          <div className="lobby-header">
            <h2>Multiplayer Chess</h2>
            <button className="back-btn" onClick={onBack}>Back</button>
          </div>

          <div className="connection-status">
            <div className={`status-indicator ${connectionStatus}`}></div>
            <span>
              {connectionStatus === 'connected' ? 'Connected' : 
               connectionStatus === 'connecting' ? 'Connecting...' : 
               'Disconnected'}
            </span>
          </div>

          <div className="player-setup">
            <h3>Your Name</h3>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Enter your name"
              maxLength={20}
              className="name-input"
            />
          </div>

          <div className="lobby-actions">
            <button 
              className="create-room-btn"
              onClick={handleCreateRoom}
              disabled={!playerName.trim() || connectionStatus !== 'connected' || isCreatingRoom}
            >
              {isCreatingRoom ? 'Creating...' : 'Create New Room'}
            </button>
          </div>

          <div className="rooms-section">
            <h3>Available Rooms</h3>
            {availableRooms.length === 0 ? (
              <p className="no-rooms">No rooms available. Create one to start playing!</p>
            ) : (
              <div className="rooms-list">
                {availableRooms.map((room) => (
                  <div key={room.id} className="room-card">
                    <div className="room-info">
                      <h4>Room {room.id}</h4>
                      <p>Host: {room.hostName}</p>
                      <p>Created: {formatTime(room.createdAt)}</p>
                      <p>Status: {room.guestName ? 'Full' : 'Waiting'}</p>
                    </div>
                    <button
                      className="join-btn"
                      onClick={() => handleJoinRoom(room)}
                      disabled={!playerName.trim() || connectionStatus !== 'connected' || !!room.guestName || isConnecting}
                    >
                      {room.guestName ? 'Full' : isConnecting ? 'Joining...' : 'Join'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && <div className="error-message">{error}</div>}
        </div>
      )}
    </div>
  );
};

export default MultiplayerLobby;
