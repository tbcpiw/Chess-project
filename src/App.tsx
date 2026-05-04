// filepath: src/App.tsx
import { useState, useRef, useEffect } from 'react';
import ChessBoard from './components/ChessBoard';
import GameInfo from './components/GameInfo';
import MultiplayerLobby from './components/MultiplayerLobby';
import AICoach from './components/AICoach';
import EmojiPanel from './components/EmojiPanel';
import EmojiContainer, { type EmojiContainerHandle } from './components/EmojiContainer';
import { useChessGame } from './hooks/useChessGame';
import { useTheme } from './contexts/ThemeContext';
import type { GameMode } from './types/chess';
import { UI_ICONS } from './config/assets';
import { websocketService } from './services/websocketService';
import { evaluateMove, getEmojiForMove, getRandomEmoji } from './utils/moveEvaluation';
import './App.css';

function App() {
  const [gameMode, setGameMode] = useState<GameMode>('PvP');
  const game = useChessGame(gameMode);
  const { theme, toggleTheme } = useTheme();
  const emojiContainerRef = useRef<EmojiContainerHandle>(null);
  
  // New feature states
  const [showMultiplayer, setShowMultiplayer] = useState(false);
  const [showAICoach, setShowAICoach] = useState(false);
  const [isPremium, setIsPremium] = useState(true);

  // Setup emoji event listeners for multiplayer and ensure gameId is set
  useEffect(() => {
    if (gameMode !== 'Multiplayer') return;

    console.log('Multiplayer mode active, checking gameId...');
    
    const handleEmojiReceived = (emojiData: any) => {
      console.log('Emoji received:', emojiData);
      if (emojiContainerRef.current) {
        emojiContainerRef.current.displayEmoji(emojiData.emoji);
      }
    };

    websocketService.onEmojiReceived(handleEmojiReceived);
  }, [gameMode]);

  // AI emoji reactions and random sends - send emojis based on player moves
  useEffect(() => {
    if (gameMode !== 'PvE' || game.moves.length === 0) return;

    // Get the last move made
    const lastMove = game.moves[game.moves.length - 1];
    
    // Only react if it's the white player (user) who just moved
    if (game.currentTurn !== 'b') return;

    // Add a small delay for AI to "think"
    const timer = setTimeout(() => {
      const evaluation = evaluateMove(game.board, lastMove, 'w');
      const emojis = getEmojiForMove(evaluation.quality);
      
      if (emojis.length > 0) {
        const randomEmoji = getRandomEmoji(emojis);
        if (randomEmoji && emojiContainerRef.current) {
          emojiContainerRef.current.displayEmoji(randomEmoji);
        }
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [game.moves, gameMode, game.board, game.currentTurn]);

  // AI sends random emojis during its turn sometimes
  useEffect(() => {
    if (gameMode !== 'PvE' || game.currentTurn !== 'b' || game.gameStatus !== 'playing') return;

    // Send emoji during AI turn (50% chance)
    const timer = setTimeout(() => {
      if (Math.random() < 0.5 && emojiContainerRef.current) {
        const randomEmojis = ['😏', '🤔', '😎', '🔥', '👀', '💪', '🧠', '⚡', '🎯', '😼'];
        const randomEmoji = randomEmojis[Math.floor(Math.random() * randomEmojis.length)];
        emojiContainerRef.current.displayEmoji(randomEmoji);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [game.currentTurn, gameMode, game.gameStatus]);

  // AI sends taunt/encourage emoji when user's turn starts sometimes
  useEffect(() => {
    if (gameMode !== 'PvE' || game.currentTurn !== 'w' || game.gameStatus !== 'playing' || game.moves.length === 0) return;

    // Send emoji when user turn starts (40% chance)
    const timer = setTimeout(() => {
      if (Math.random() < 0.4 && emojiContainerRef.current) {
        const randomEmojis = ['⌛', '🤨', '🙃', '🎲', '👋', '🤝', '🏆', '🎮'];
        const randomEmoji = randomEmojis[Math.floor(Math.random() * randomEmojis.length)];
        emojiContainerRef.current.displayEmoji(randomEmoji);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [game.currentTurn, gameMode, game.gameStatus, game.moves.length]);

  return (
    <div className="app">
      <div className="header">
        <h1>Chess Master</h1>
        <div className="header-buttons">
          <button className="header-btn" onClick={() => setShowMultiplayer(true)}>
            {UI_ICONS.multiplayer && <img src={UI_ICONS.multiplayer} className="btn-icon" alt="" />}
            <span>Multiplayer</span>
          </button>
          <button className="header-btn" onClick={() => setShowAICoach(true)}>
            {UI_ICONS.aiCoach && <img src={UI_ICONS.aiCoach} className="btn-icon" alt="" />}
            <span>AI Coach</span>
          </button>
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'light' ? (
              UI_ICONS.themeLight ? <img src={UI_ICONS.themeLight} className="theme-icon" alt="Light" /> : <span className="theme-text">L</span>
            ) : (
              UI_ICONS.themeDark ? <img src={UI_ICONS.themeDark} className="theme-icon" alt="Dark" /> : <span className="theme-text">D</span>
            )}
          </button>
        </div>
      </div>
      <div className="game-container">
        <ChessBoard
          board={game.board}
          selectedSquare={game.selectedSquare}
          validMoves={game.validMoves}
          onSquareClick={game.handleSquareClick}
        />
        <div className="game-right-panel">
          <GameInfo
            currentTurn={game.currentTurn}
            gameMode={gameMode}
            gameStatus={game.gameStatus}
            capturedPieces={game.capturedPieces}
            moveHistory={game.moveHistory}
            board={game.board}
            turnStartTime={game.turnStartTime}
            wTotalTime={game.wTotalTime}
            bTotalTime={game.bTotalTime}
            onModeChange={(mode) => {
              setGameMode(mode);
              game.resetGame();
            }}
            onReset={game.resetGame}
          />
          <div className="emoji-controls">
            <EmojiPanel
              onEmojiSelect={(emoji) => {
                console.log('Emoji selected:', emoji, 'Game mode:', gameMode);
                if (gameMode === 'Multiplayer') {
                  const sent = websocketService.sendEmoji(emoji);
                  console.log('Emoji send result:', sent);
                  if (sent && emojiContainerRef.current) {
                    emojiContainerRef.current.displayEmoji(emoji);
                  }
                } else if (gameMode === 'PvE' && emojiContainerRef.current) {
                  emojiContainerRef.current.displayEmoji(emoji);
                }
              }}
              isVisible={gameMode === 'Multiplayer' || gameMode === 'PvE'}
            />
          </div>
        </div>
      </div>

      {/* Emoji Display Container */}
      <EmojiContainer ref={emojiContainerRef} />

      {/* New Feature Components */}
      <MultiplayerLobby
        isVisible={showMultiplayer}
        onBack={() => setShowMultiplayer(false)}
        onGameStart={(gameData) => {
          console.log('Multiplayer game started:', gameData);
          console.log('Setting gameId to:', gameData.gameId);
          websocketService.setCurrentGameId(gameData.gameId);
          game.setPlayerColor(gameData.color);
          setGameMode('Multiplayer');
          setShowMultiplayer(false);
          game.resetGame();
        }}
      />

      <AICoach
        isVisible={showAICoach}
        onClose={() => setShowAICoach(false)}
        moves={game.moves}
        initialBoard={game.board}
        playerColor={'w'}
      />

    </div>
  );
}

export default App;
