import React, { useState, useEffect } from 'react';
import type { GameMode, GameStatus, Piece } from '../types/chess';
import { isCheck } from '../utils/chessLogic';
import { UI_ICONS } from '../config/assets';
import './GameInfo.css';

interface GameInfoProps {
  currentTurn: 'w' | 'b';
  gameMode: GameMode;
  gameStatus: GameStatus;
  capturedPieces: { w: Piece[]; b: Piece[] };
  moveHistory: string[];
  board: (Piece | null)[][];
  turnStartTime?: number;
  wTotalTime?: number;
  bTotalTime?: number;
  onModeChange: (mode: GameMode) => void;
  onReset: () => void;
}

const GameInfo: React.FC<GameInfoProps> = ({
  currentTurn,
  gameMode,
  gameStatus,
  capturedPieces,
  moveHistory,
  board,
  turnStartTime = Date.now(),
  wTotalTime = 0,
  bTotalTime = 0,
  onModeChange,
  onReset,
}) => {
  const [currentWhiteTime, setCurrentWhiteTime] = useState(wTotalTime);
  const [currentBlackTime, setCurrentBlackTime] = useState(bTotalTime);

  useEffect(() => {
    const updateTimer = () => {
      const elapsed = Math.floor((Date.now() - turnStartTime) / 1000) * 1000;
      if (currentTurn === 'w') {
        setCurrentWhiteTime(wTotalTime + elapsed);
        setCurrentBlackTime(bTotalTime);
      } else {
        setCurrentBlackTime(bTotalTime + elapsed);
        setCurrentWhiteTime(wTotalTime);
      }
    };
    updateTimer();
    if (gameStatus === 'playing') {
      const interval = setInterval(updateTimer, 1000);
      return () => clearInterval(interval);
    }
  }, [turnStartTime, currentTurn, wTotalTime, bTotalTime, gameStatus]);

  const formatTimer = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const PIECE_SYMBOLS: Record<string, string> = {
    'p': '♟', 'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚',
  };

  const renderCapturedPieces = (pieces: Piece[]) => {
    if (pieces.length === 0) return null;
    
    const counts: Record<string, number> = {};
    pieces.forEach(p => {
      counts[p.type] = (counts[p.type] || 0) + 1;
    });

    return (
      <div className="pieces">
        {Object.entries(counts).map(([type, count]) => (
          <span key={type} className="captured-piece-group">
            <span className="captured-piece">{PIECE_SYMBOLS[type]}</span>
            {count > 1 && <span className="captured-count">x{count}</span>}
          </span>
        ))}
        <span className="score">(+{getScore(pieces)})</span>
      </div>
    );
  };
  const getStatusText = (): React.ReactNode => {
    switch (gameStatus) {
      case 'checkmate':
        const winner = currentTurn === 'w' ? 'Black' : 'White';
        const isRobotWin = gameMode === 'PvE' && winner === 'Black';
        const isPlayerWin = gameMode === 'PvE' && winner === 'White';
        
        if (isRobotWin) {
          return (
            <span className="status-with-icon">
              {UI_ICONS.robotWin && <img src={UI_ICONS.robotWin} className="status-icon" alt="" />}
              ROBOT WINS! You lost!
            </span>
          );
        } else if (isPlayerWin) {
          return (
            <span className="status-with-icon">
              {UI_ICONS.playerWin && <img src={UI_ICONS.playerWin} className="status-icon" alt="" />}
              YOU WIN! Robot defeated!
            </span>
          );
        } else {
          return `Checkmate! ${winner} wins!`;
        }
      case 'draw':
        return 'Draw!';
      case 'stalemate':
        return 'Stalemate!';
      default:
        const inCheck = gameStatus === 'playing' && isCheck(board, currentTurn);
        const baseText = `${currentTurn === 'w' ? 'White' : 'Black'}'s turn`;
        return inCheck ? <span className="check-alert">{baseText} - CHECK!</span> : baseText;
    }
  };

  const getStatusClassName = () => {
    if (gameStatus === 'checkmate') {
      const winner = currentTurn === 'w' ? 'Black' : 'White';
      const isRobotWin = gameMode === 'PvE' && winner === 'Black';
      const isPlayerWin = gameMode === 'PvE' && winner === 'White';
      
      if (isRobotWin) return 'status robot-win';
      if (isPlayerWin) return 'status player-win';
      return 'status checkmate';
    }
    return 'status';
  };

  const getPieceValue = (type: string): number => {
    const values: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    return values[type] || 0;
  };

  const getScore = (pieces: Piece[]) => {
    return pieces.reduce((sum, p) => sum + getPieceValue(p.type), 0);
  };

  return (
    <div className="game-info">
      <div className={getStatusClassName()}>{getStatusText()}</div>
      
      <div className="mode-selector">
        <button
          className={gameMode === 'PvP' ? 'active' : ''}
          onClick={() => onModeChange('PvP')}
        >
          2 Players
        </button>
        <button
          className={gameMode === 'PvE' ? 'active' : ''}
          onClick={() => onModeChange('PvE')}
        >
          vs AI
        </button>
      </div>

      <div className="game-timers-container">
        <div className={`player-timer ${currentTurn === 'w' ? 'active-timer' : ''}`}>
          <span className="timer-label">White</span>
          <span className="timer-value">{formatTimer(currentWhiteTime)}</span>
        </div>
        <div className={`player-timer ${currentTurn === 'b' ? 'active-timer' : ''}`}>
          <span className="timer-label">Black</span>
          <span className="timer-value">{formatTimer(currentBlackTime)}</span>
        </div>
      </div>

      {(capturedPieces.w.length > 0 || capturedPieces.b.length > 0) && (
        <div className="captured-section">
          {capturedPieces.w.length > 0 && (
            <div className="captured white-captured">
              <span className="label">White captured:</span>
              {renderCapturedPieces(capturedPieces.w)}
            </div>
          )}
          {capturedPieces.b.length > 0 && (
            <div className="captured black-captured">
              <span className="label">Black captured:</span>
              {renderCapturedPieces(capturedPieces.b)}
            </div>
          )}
        </div>
      )}

      <div className="move-history">
        <span className="label">Moves:</span>
        <div className="moves">
          {moveHistory.slice(-10).map((move, i) => (
            <span key={i} className="move">{move}</span>
          ))}
        </div>
      </div>

      <button className="reset-btn" onClick={onReset}>
        New Game
      </button>
    </div>
  );
};

export default GameInfo;