// filepath: server.js
import { WebSocketServer } from 'ws';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000
app.listen(PORT)

// Middleware
app.use(cors());
app.use(express.json());

process.on('uncaughtException', (err) => {
  console.error('CRITICAL UNCAUGHT EXCEPTION:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Game state storage
import Stripe from 'stripe';
require('dotenv').config()
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)


const gameRooms = new Map();
const players = new Map();
const leaderboards = new Map(); // city -> array of players

// WebSocket server
const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  console.log('New WebSocket connection');

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      handleMessage(ws, data);
    } catch (error) {
      console.error('Error parsing message:', error);
      safeSend(ws, { type: 'error', data: 'Invalid message format' });
    }
  });

  ws.on('close', () => {
    handleDisconnect(ws);
  });

  ws.on('error', (err) => {
    console.error('WebSocket Error:', err);
  });
});

function safeSend(ws, message) {
  if (ws && ws.readyState === 1) {
    try {
      ws.send(JSON.stringify(message));
    } catch (e) {
      console.error('Error sending message:', e);
    }
  }
}

function handleMessage(ws, message) {
  try {
    const { type, data } = message;

    switch (type) {
      case 'connect':
        handleConnect(ws, data);
        break;
      case 'createRoom':
        handleCreateRoom(ws, data);
        break;
      case 'joinRoom':
        handleJoinRoom(ws, data);
        break;
      case 'leaveRoom':
        handleLeaveRoom(ws, data);
        break;
      case 'makeMove':
        handleMakeMove(ws, data);
        break;
      case 'sendEmoji':
        handleSendEmoji(ws, data);
        break;
      case 'getRooms':
        handleGetRooms(ws, data);
        break;
      case 'updateLeaderboard':
        handleUpdateLeaderboard(ws, data);
        break;
      default:
        safeSend(ws, { type: 'error', data: 'Unknown message type' });
    }
  } catch (error) {
    console.error('Error in handleMessage:', error);
  }
}

function handleConnect(ws, data) {
  const { playerId } = data;
  players.set(playerId, { ws, connected: true });
  console.log(`Player ${playerId} connected`);
}

function handleCreateRoom(ws, data) {
  const { playerId, playerName, isPrivate } = data;
  const roomId = uuidv4().substr(0, 8);

  const room = {
    id: roomId,
    hostId: playerId,
    hostName: playerName,
    guestId: null,
    guestName: null,
    board: createInitialBoard(),
    currentTurn: 'w',
    gameStatus: 'playing',
    moveHistory: [],
    createdAt: new Date(),
    isPrivate
  };

  gameRooms.set(roomId, room);
  ws.roomId = roomId;
  ws.playerId = playerId;

  safeSend(ws, { type: 'roomCreated', data: room });
  broadcastRooms();
}

function handleJoinRoom(ws, data) {
  const { roomId, playerId, playerName } = data;
  const room = gameRooms.get(roomId);

  if (!room) {
    safeSend(ws, { type: 'error', data: 'Room not found' });
    return;
  }

  if (room.guestId) {
    safeSend(ws, { type: 'error', data: 'Room is full' });
    return;
  }

  room.guestId = playerId;
  room.guestName = playerName;

  ws.roomId = roomId;
  ws.playerId = playerId;

  // Notify both players
  const hostWs = players.get(room.hostId)?.ws;
  if (hostWs) {
    safeSend(hostWs, {
      type: 'playerJoined',
      data: { id: playerId, name: playerName }
    });
  }

  safeSend(ws, {
    type: 'gameStart',
    data: {
      gameId: roomId,
      opponent: { id: room.hostId, name: room.hostName },
      color: 'b'
    }
  });

  if (hostWs) {
    safeSend(hostWs, {
      type: 'gameStart',
      data: {
        gameId: roomId,
        opponent: { id: playerId, name: playerName },
        color: 'w'
      }
    });
  }

  broadcastRooms();
}

function handleLeaveRoom(ws, data) {
  const { gameId, playerId } = data;
  const room = gameRooms.get(gameId);

  if (room) {
    // Notify other player
    const otherPlayerId = room.hostId === playerId ? room.guestId : room.hostId;
    const otherWs = players.get(otherPlayerId)?.ws;

    if (otherWs) {
      safeSend(otherWs, { type: 'playerLeft' });
    }

    gameRooms.delete(gameId);
  }

  ws.roomId = null;
  broadcastRooms();
}

function handleMakeMove(ws, data) {
  const { gameId, playerId, move } = data;
  const room = gameRooms.get(gameId);

  if (!room) {
    safeSend(ws, { type: 'error', data: 'Game not found' });
    return;
  }

  // Simple move validation (in production, use full chess logic)
  const isValidMove = validateMove(room.board, move, room.currentTurn);

  if (!isValidMove) {
    safeSend(ws, { type: 'error', data: 'Invalid move' });
    return;
  }

  // Apply move
  room.board = applyMove(room.board, move);
  room.currentTurn = room.currentTurn === 'w' ? 'b' : 'w';
  room.moveHistory.push(move);

  const otherWs = playerId === room.hostId ? players.get(room.guestId)?.ws : players.get(room.hostId)?.ws;
  if (otherWs) {
    safeSend(otherWs, { type: 'moveUpdate', data: move });
  }
}

function handleSendEmoji(ws, data) {
  const { gameId, playerId, emoji } = data;
  const room = gameRooms.get(gameId);

  if (!room) {
    console.log('Game not found for emoji:', gameId);
    safeSend(ws, { type: 'error', data: 'Game not found' });
    return;
  }

  console.log(`Emoji sent in game ${gameId} by ${playerId}:`, emoji);

  // Send emoji to the opponent
  const isHost = playerId === room.hostId;
  const opponentId = isHost ? room.guestId : room.hostId;
  
  if (opponentId) {
    const opponentPlayer = players.get(opponentId);
    if (opponentPlayer && opponentPlayer.ws) {
      safeSend(opponentPlayer.ws, { 
        type: 'emojiReceived', 
        data: { 
          emoji, 
          fromPlayerId: playerId 
        } 
      });
      console.log(`Emoji forwarded to opponent ${opponentId}`);
    } else {
      console.log(`Opponent ${opponentId} not found or no WebSocket`);
    }
  } else {
    console.log('No opponent in room');
  }
}

function handleGetRooms(ws, data) {
  const publicRooms = Array.from(gameRooms.values())
    .filter(room => !room.isPrivate && !room.guestId)
    .map(room => ({
      id: room.id,
      hostId: room.hostId,
      hostName: room.hostName,
      createdAt: room.createdAt
    }));

  safeSend(ws, { type: 'roomsUpdate', data: publicRooms });
}

function handleUpdateLeaderboard(ws, data) {
  const { playerName, city, rating, result } = data;

  if (!leaderboards.has(city)) {
    leaderboards.set(city, []);
  }

  const cityLeaderboard = leaderboards.get(city);
  const existingPlayer = cityLeaderboard.find(p => p.name === playerName);

  if (existingPlayer) {
    existingPlayer.rating = Math.max(0, (existingPlayer.rating || 1200) + (result === 'win' ? 25 : result === 'loss' ? -25 : 0));
    existingPlayer.games = (existingPlayer.games || 0) + 1;
  } else {
    cityLeaderboard.push({
      name: playerName,
      rating: rating || 1200 + (result === 'win' ? 25 : result === 'loss' ? -25 : 0),
      games: 1,
      wins: result === 'win' ? 1 : 0
    });
  }

  // Sort by rating
  cityLeaderboard.sort((a, b) => b.rating - a.rating);

  // Keep only top 100
  leaderboards.set(city, cityLeaderboard.slice(0, 100));
}

function broadcastRooms() {
  const publicRooms = Array.from(gameRooms.values())
    .filter(room => !room.isPrivate && !room.guestId)
    .map(room => ({
      id: room.id,
      hostId: room.hostId,
      hostName: room.hostName,
      createdAt: room.createdAt
    }));

  players.forEach(player => {
    if (player.ws) {
      safeSend(player.ws, { type: 'roomsUpdate', data: publicRooms });
    }
  });
}

function handleDisconnect(ws) {
  try {
    if (ws.roomId) {
      handleLeaveRoom(ws, { gameId: ws.roomId, playerId: ws.playerId });
    }

    if (ws.playerId) {
      players.set(ws.playerId, { ws: null, connected: false });
    }
  } catch (error) {
    console.error('Error in handleDisconnect:', error);
  }
}

// REST API endpoints
app.get('/api/leaderboard/:city', (req, res) => {
  const { city } = req.params;
  const leaderboard = leaderboards.get(city) || [];
  res.json(leaderboard.slice(0, 10)); // Top 10
});

app.get('/api/leaderboards', (req, res) => {
  const allLeaderboards = {};
  leaderboards.forEach((players, city) => {
    allLeaderboards[city] = players.slice(0, 5); // Top 5 per city
  });
  res.json(allLeaderboards);
});

// Stripe integration endpoint
app.post('/api/create-checkout-session', async (req, res) => {
  const { skinId, userId } = req.body;

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Premium Chess Skin: ${skinId || 'Neon'}`,
              description: 'Unlock this exclusive visual theme for your chess pieces!',
            },
            unit_amount: 499, // $4.99 in cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      // Ensure these match the frontend URL you're developing on
      success_url: 'http://localhost:5173/?success=true&session_id={CHECKOUT_SESSION_ID}',
      cancel_url: 'http://localhost:5173/?canceled=true',
      metadata: {
        skinId: skinId || 'default',
        userId: userId || 'anonymous'
      }
    });

    // We send back both ID and URL so frontend can choose how to redirect
    res.json({ id: session.id, url: session.url });
  } catch (error) {
    console.error('Stripe error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/verify-purchase', (req, res) => {
  const { sessionId, userId } = req.body;

  // In production, verify with Stripe
  const isVerified = sessionId.startsWith('cs_test_');

  if (isVerified) {
    // Grant premium features
    res.json({ success: true, premium: true });
  } else {
    res.json({ success: false, premium: false });
  }
});

// Chess helper functions
function createInitialBoard() {
  const board = Array(8).fill(null).map(() => Array(8).fill(null));

  // Set up pieces (simplified)
  const pieceOrder = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

  // Black pieces
  pieceOrder.forEach((piece, i) => {
    board[0][i] = { type: piece, color: 'b' };
    board[1][i] = { type: 'p', color: 'b' };
  });

  // White pieces
  pieceOrder.forEach((piece, i) => {
    board[7][i] = { type: piece, color: 'w' };
    board[6][i] = { type: 'p', color: 'w' };
  });

  return board;
}

function validateMove(board, move, currentTurn) {
  const piece = board[move.from.row][move.from.col];

  if (!piece || piece.color !== currentTurn) {
    return false;
  }

  // Simplified validation - in production, use full chess logic
  const targetPiece = board[move.to.row][move.to.col];
  if (targetPiece && targetPiece.color === currentTurn) {
    return false;
  }

  return true;
}

function applyMove(board, move) {
  const newBoard = board.map(row => [...row]);
  const piece = newBoard[move.from.row][move.from.col];

  newBoard[move.to.row][move.to.col] = piece;
  newBoard[move.from.row][move.from.col] = null;

  return newBoard;
}

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`Chess server running on port ${PORT}`);
  console.log(`WebSocket server ready`);
});
