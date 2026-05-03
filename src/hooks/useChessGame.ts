// filepath: src/hooks/useChessGame.ts
import { useState, useCallback, useEffect } from 'react';
import type { Color, GameMode, GameStatus, Square, Move, Piece, GameState } from '../types/chess';
import { INITIAL_BOARD_SETUP, getValidMoves, makeMove, isCheckmate, isStalemate, isDraw, isCheck } from '../utils/chessLogic';
import { moveToAlgebraicNotation, squareToNotation } from '../utils/chessNotation';
import { getBestMove } from '../utils/chessAI';
import { websocketService } from '../services/websocketService';

const isValidPos = (row: number, col: number) => row >= 0 && row < 8 && col >= 0 && col < 8;

const saveGameState = (state: {
  board: (Piece | null)[][];
  currentTurn: Color;
  gameStatus: GameStatus;
  capturedPieces: { w: Piece[]; b: Piece[] };
  moveHistory: string[];
  moves: Move[];
  castlingRights: { w: { kingside: boolean; queenside: boolean }; b: { kingside: boolean; queenside: boolean } };
  playerColor?: Color | null;
  turnStartTime?: number;
  wTotalTime?: number;
  bTotalTime?: number;
}) => {
  try {
    localStorage.setItem('chessGameState', JSON.stringify(state));
  } catch (error) {
    console.warn('Failed to save game state:', error);
  }
};

const loadGameState = () => {
  try {
    const saved = localStorage.getItem('chessGameState');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.warn('Failed to load game state:', error);
  }
  return null;
};

export const useChessGame = (gameMode: GameMode = 'PvP') => {
  const savedState = loadGameState();
  
  const [board, setBoard] = useState<(Piece | null)[][]>(
    savedState?.board || INITIAL_BOARD_SETUP.map(row => [...row])
  );
  const [currentTurn, setCurrentTurn] = useState<Color>(
    savedState?.currentTurn || 'w'
  );
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [validMoves, setValidMoves] = useState<Square[]>([]);
  const [gameStatus, setGameStatus] = useState<GameStatus>(
    savedState?.gameStatus || 'playing'
  );
  const [capturedPieces, setCapturedPieces] = useState<{ w: Piece[]; b: Piece[] }>(
    savedState?.capturedPieces || { w: [], b: [] }
  );
  const [moveHistory, setMoveHistory] = useState<string[]>(
    savedState?.moveHistory || []
  );
  const [moves, setMoves] = useState<Move[]>(
    savedState?.moves || []
  );
  const [castlingRights, setCastlingRights] = useState(
    savedState?.castlingRights || {
      w: { kingside: true, queenside: true },
      b: { kingside: true, queenside: true }
    }
  );
  const [lastMove, setLastMove] = useState<Move | undefined>(savedState?.lastMove);
  const [playerColor, setPlayerColor] = useState<Color | null>(savedState?.playerColor || null);
  const [turnStartTime, setTurnStartTime] = useState<number>(savedState?.turnStartTime || Date.now());
  const [wTotalTime, setWTotalTime] = useState<number>(savedState?.wTotalTime || 0);
  const [bTotalTime, setBTotalTime] = useState<number>(savedState?.bTotalTime || 0);

  const updateGameStatus = useCallback((newBoard: (Piece | null)[][], turn: Color) => {
    if (isCheckmate(newBoard, turn)) {
      setGameStatus('checkmate');
    } else if (isStalemate(newBoard, turn)) {
      setGameStatus('stalemate');
    } else if (isDraw(newBoard)) {
      setGameStatus('draw');
    } else {
      setGameStatus('playing');
    }
  }, []);

  // Save game state to localStorage whenever it changes
  useEffect(() => {
    saveGameState({
      board,
      currentTurn,
      gameStatus,
      capturedPieces,
      moveHistory,
      moves,
      castlingRights,
      playerColor,
      turnStartTime,
      wTotalTime,
      bTotalTime,
    });
  }, [board, currentTurn, gameStatus, capturedPieces, moveHistory, moves, castlingRights, playerColor, turnStartTime, wTotalTime, bTotalTime]);

  const handleSquareClick = useCallback((row: number, col: number) => {
    if (gameStatus !== 'playing') return;

    const square: Square = { row, col };
    const piece = board[row][col];

    // Restrict moves if in multiplayer mode and it's not our turn or our piece
    if (gameMode === 'Multiplayer' && playerColor) {
      // If it's not our turn and we are clicking, ignore.
      if (currentTurn !== playerColor) return;
    }

    // If clicking on a valid move destination
    if (selectedSquare && validMoves.some(m => m.row === row && m.col === col)) {
      const targetPiece = board[row][col];
      
      // Check if this is an en passant capture
      const movingPiece = board[selectedSquare.row][selectedSquare.col];
      const isEnPassant = movingPiece && movingPiece.type === 'p' && lastMove && lastMove.piece && lastMove.piece.type === 'p' &&
                         Math.abs(lastMove.from.row - lastMove.to.row) === 2 &&
                         selectedSquare.row === (movingPiece.color === 'w' ? 3 : 4) && 
                         Math.abs(selectedSquare.col - lastMove.to.col) === 1 &&
                         row === (movingPiece.color === 'w' ? lastMove.to.row - 1 : lastMove.to.row + 1) &&
                         col === lastMove.to.col;
      
      // Track captured pieces
      if (targetPiece) {
        const capturedColor = targetPiece.color;
        setCapturedPieces(prev => ({
          ...prev,
          [capturedColor]: [...prev[capturedColor], { ...targetPiece }],
        }));
      }
      
      // Handle en passant capture (the captured pawn is not on the target square)
      if (isEnPassant && lastMove && lastMove.piece) {
        const capturedPawnRow = currentTurn === 'w' ? row + 1 : row - 1;
        if (isValidPos(capturedPawnRow, col)) {
          setCapturedPieces(prev => ({
            ...prev,
            [currentTurn === 'w' ? 'b' : 'w']: [...prev[currentTurn === 'w' ? 'b' : 'w'], { ...lastMove.piece }],
          }));
        }
      }

      const move: Move = { 
        from: selectedSquare, 
        to: square, 
        piece: movingPiece || undefined,
        enPassant: isEnPassant || undefined
      };
      
      const newBoard = makeMove(board, move);
      setBoard(newBoard);
      
      // Update castling rights
      const newCastlingRights = { ...castlingRights };
      
      if (movingPiece) {
        // King moves lose all castling rights
        if (movingPiece.type === 'k') {
          newCastlingRights[movingPiece.color].kingside = false;
          newCastlingRights[movingPiece.color].queenside = false;
        }
        // Rook moves lose castling rights on that side
        else if (movingPiece.type === 'r') {
          if (selectedSquare.col === 0) {
            newCastlingRights[movingPiece.color].queenside = false;
          } else if (selectedSquare.col === 7) {
            newCastlingRights[movingPiece.color].kingside = false;
          }
        }
      }
      
      // If a rook is captured, update castling rights
      const capturedPiece = board[row][col];
      if (capturedPiece && capturedPiece.type === 'r') {
        if (col === 0) {
          newCastlingRights[capturedPiece.color].queenside = false;
        } else if (col === 7) {
          newCastlingRights[capturedPiece.color].kingside = false;
        }
      }
      
      setCastlingRights(newCastlingRights);
      
      // Generate proper algebraic notation
      const newTurn = currentTurn === 'w' ? 'b' : 'w';
      const isCapture = !!targetPiece || isEnPassant;
      const isCheckAfterMove = isCheck(newBoard, newTurn);
      const isCheckmateAfterMove = isCheckmate(newBoard, newTurn);
      
      // Check for castling
      let isCastling: 'kingside' | 'queenside' | null = null;
      if (movingPiece && movingPiece.type === 'k') {
        if (selectedSquare.col === 4 && col === 6) {
          isCastling = 'kingside';
        } else if (selectedSquare.col === 4 && col === 2) {
          isCastling = 'queenside';
        }
      }
      
      const moveNotation = moveToAlgebraicNotation(
        move,
        board,
        isCheckAfterMove,
        isCheckmateAfterMove,
        isCapture,
        isEnPassant,
        isCastling
      );
      
      setMoveHistory(prev => [...prev, moveNotation]);
      setMoves(prev => [...prev, move]);
      
      const elapsed = Date.now() - turnStartTime;
      if (currentTurn === 'w') {
        setWTotalTime(prev => prev + elapsed);
      } else {
        setBTotalTime(prev => prev + elapsed);
      }
      
      setCurrentTurn(newTurn);
      setLastMove(move);
      setTurnStartTime(Date.now());
      updateGameStatus(newBoard, newTurn);
      
      setSelectedSquare(null);
      setValidMoves([]);

      // Broadcast move if multiplayer
      if (gameMode === 'Multiplayer') {
        websocketService.makeMove(move);
      }
      return;
    }

    // If clicking on own piece, select it
    if (piece && piece.color === currentTurn) {
      if (gameMode === 'Multiplayer' && playerColor && piece.color !== playerColor) return;
      setSelectedSquare(square);
      setValidMoves(getValidMoves(board, square, castlingRights, lastMove));
    } else {
      setSelectedSquare(null);
      setValidMoves([]);
    }
  }, [board, currentTurn, selectedSquare, validMoves, gameStatus, updateGameStatus]);

  // AI move for PvE mode
  useEffect(() => {
    if (gameMode === 'PvE' && currentTurn === 'b' && gameStatus === 'playing') {
      const timeout = setTimeout(() => {
        // Use improved AI to get best move
        const bestMove = getBestMove(board, 'b', 'medium', castlingRights, lastMove);
        
        if (bestMove) {
          const targetPiece = board[bestMove.to.row][bestMove.to.col];
          
          if (targetPiece) {
            const capturedColor = targetPiece.color;
            setCapturedPieces(prev => ({
              ...prev,
              [capturedColor]: [...prev[capturedColor], { ...targetPiece }],
            }));
          }
          
          const newBoard = makeMove(board, bestMove);
          setBoard(newBoard);
          setLastMove(bestMove);
          
          // Generate proper algebraic notation for AI move
          const isAiCapture = !!targetPiece;
          const isAiCheckAfterMove = isCheck(newBoard, 'w');
          const isAiCheckmateAfterMove = isCheckmate(newBoard, 'w');
          
          // Check for AI castling
          let isAiCastling: 'kingside' | 'queenside' | null = null;
          const aiMovingPiece = bestMove.piece;
          if (aiMovingPiece && aiMovingPiece.type === 'k') {
            if (bestMove.from.col === 4 && bestMove.to.col === 6) {
              isAiCastling = 'kingside';
            } else if (bestMove.from.col === 4 && bestMove.to.col === 2) {
              isAiCastling = 'queenside';
            }
          }
          
          const aiMoveNotation = moveToAlgebraicNotation(
            bestMove,
            board,
            isAiCheckAfterMove,
            isAiCheckmateAfterMove,
            isAiCapture,
            false, // AI doesn't do en passant for simplicity
            isAiCastling
          );
          
          setMoveHistory(prev => [...prev, aiMoveNotation]);
          setMoves(prev => [...prev, bestMove]);
          
          const elapsed = Date.now() - turnStartTime;
          setBTotalTime(prev => prev + elapsed);
          
          setCurrentTurn('w');
          setTurnStartTime(Date.now());
          updateGameStatus(newBoard, 'w');
        }
      }, 1000); // Slightly longer delay for AI thinking
      return () => clearTimeout(timeout);
    }
  }, [gameMode, currentTurn, gameStatus, board, castlingRights, lastMove, updateGameStatus]);

  const resetGame = useCallback(() => {
    setBoard(INITIAL_BOARD_SETUP.map(row => [...row]));
    setCurrentTurn('w');
    setSelectedSquare(null);
    setValidMoves([]);
    setGameStatus('playing');
    setCapturedPieces({ w: [], b: [] });
    setMoveHistory([]);
    setMoves([]);
    setCastlingRights({
      w: { kingside: true, queenside: true },
      b: { kingside: true, queenside: true }
    });
    setLastMove(undefined);
    setTurnStartTime(Date.now());
    setWTotalTime(0);
    setBTotalTime(0);
    // Don't reset playerColor here so they can play again with same color
  }, []);

  // Listen for multiplayer moves
  useEffect(() => {
    if (gameMode !== 'Multiplayer') return;

    const handleOpponentMove = (move: Move) => {
      // Only process move if it's the opponent's turn
      if (currentTurn === playerColor) return;

      const targetPiece = board[move.to.row][move.to.col];
      const movingPiece = board[move.from.row][move.from.col];
      
      // En passant check for opponent move
      const isEnPassant = movingPiece && movingPiece.type === 'p' && lastMove && lastMove.piece && lastMove.piece.type === 'p' &&
                         Math.abs(lastMove.from.row - lastMove.to.row) === 2 &&
                         move.to.row === (movingPiece.color === 'w' ? lastMove.to.row - 1 : lastMove.to.row + 1) &&
                         move.to.col === lastMove.to.col;

      if (targetPiece) {
        const capturedColor = targetPiece.color;
        setCapturedPieces(prev => ({
          ...prev,
          [capturedColor]: [...prev[capturedColor], { ...targetPiece }],
        }));
      }

      if (isEnPassant && lastMove && lastMove.piece) {
        const capturedPawnRow = currentTurn === 'w' ? move.to.row + 1 : move.to.row - 1;
        if (isValidPos(capturedPawnRow, move.to.col)) {
          setCapturedPieces(prev => ({
            ...prev,
            [currentTurn === 'w' ? 'b' : 'w']: [...prev[currentTurn === 'w' ? 'b' : 'w'], { ...lastMove.piece }],
          }));
        }
      }

      const newBoard = makeMove(board, move);
      setBoard(newBoard);
      
      // Update castling rights
      const newCastlingRights = { ...castlingRights };
      if (movingPiece) {
        if (movingPiece.type === 'k') {
          newCastlingRights[movingPiece.color].kingside = false;
          newCastlingRights[movingPiece.color].queenside = false;
        } else if (movingPiece.type === 'r') {
          if (move.from.col === 0) {
            newCastlingRights[movingPiece.color].queenside = false;
          } else if (move.from.col === 7) {
            newCastlingRights[movingPiece.color].kingside = false;
          }
        }
      }
      
      if (targetPiece && targetPiece.type === 'r') {
        if (move.to.col === 0) {
          newCastlingRights[targetPiece.color].queenside = false;
        } else if (move.to.col === 7) {
          newCastlingRights[targetPiece.color].kingside = false;
        }
      }
      setCastlingRights(newCastlingRights);

      const newTurn = currentTurn === 'w' ? 'b' : 'w';
      const isCapture = !!targetPiece || isEnPassant;
      const isCheckAfterMove = isCheck(newBoard, newTurn);
      const isCheckmateAfterMove = isCheckmate(newBoard, newTurn);
      
      let isCastling: 'kingside' | 'queenside' | null = null;
      if (movingPiece && movingPiece.type === 'k') {
        if (move.from.col === 4 && move.to.col === 6) isCastling = 'kingside';
        else if (move.from.col === 4 && move.to.col === 2) isCastling = 'queenside';
      }
      
      const moveNotation = moveToAlgebraicNotation(
        move, board, isCheckAfterMove, isCheckmateAfterMove, isCapture, isEnPassant, isCastling
      );
      
      setMoveHistory(prev => [...prev, moveNotation]);
      setMoves(prev => [...prev, move]);
      
      const elapsed = Date.now() - turnStartTime;
      if (currentTurn === 'w') {
        setWTotalTime(prev => prev + elapsed);
      } else {
        setBTotalTime(prev => prev + elapsed);
      }

      setCurrentTurn(newTurn);
      setLastMove(move);
      setTurnStartTime(Date.now());
      updateGameStatus(newBoard, newTurn);
    };

    websocketService.onMoveUpdate(handleOpponentMove);
  }, [gameMode, board, currentTurn, playerColor, castlingRights, lastMove, updateGameStatus]);

  return {
    board,
    currentTurn,
    selectedSquare,
    validMoves,
    gameMode,
    gameStatus,
    capturedPieces,
    moveHistory,
    moves,
    playerColor,
    setPlayerColor,
    turnStartTime,
    wTotalTime,
    bTotalTime,
    handleSquareClick,
    resetGame,
  };
};