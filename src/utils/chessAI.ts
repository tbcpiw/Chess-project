// filepath: src/utils/chessAI.ts
import type { Piece, Square, Color, Move } from '../types/chess';
import { getValidMoves, makeMove, isCheck, isCheckmate } from './chessLogic';

const PIECE_VALUES: Record<string, number> = {
  'p': 1,
  'n': 3,
  'b': 3,
  'r': 5,
  'q': 9,
  'k': 0
};

const POSITION_VALUES = {
  'p': [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [5, 5, 5, 5, 5, 5, 5, 5],
    [1, 1, 2, 3, 3, 2, 1, 1],
    [0.5, 0.5, 1, 2.5, 2.5, 1, 0.5, 0.5],
    [0, 0, 0, 2, 2, 0, 0, 0],
    [0.5, -0.5, -1, 0, 0, -1, -0.5, 0.5],
    [0.5, 1, 1, -2, -2, 1, 1, 0.5],
    [0, 0, 0, 0, 0, 0, 0, 0]
  ],
  'n': [
    [-5, -4, -3, -3, -3, -3, -4, -5],
    [-4, -2, 0, 0, 0, 0, -2, -4],
    [-3, 0, 1, 1.5, 1.5, 1, 0, -3],
    [-3, 0.5, 1.5, 2, 2, 1.5, 0.5, -3],
    [-3, 0, 1.5, 2, 2, 1.5, 0, -3],
    [-3, 0.5, 1, 1.5, 1.5, 1, 0.5, -3],
    [-4, -2, 0, 0.5, 0.5, 0, -2, -4],
    [-5, -4, -3, -3, -3, -3, -4, -5]
  ],
  'b': [
    [-2, -1, -1, -1, -1, -1, -1, -2],
    [-1, 0, 0, 0, 0, 0, 0, -1],
    [-1, 0, 0.5, 1, 1, 0.5, 0, -1],
    [-1, 0.5, 0.5, 1, 1, 0.5, 0.5, -1],
    [-1, 0, 1, 1, 1, 1, 0, -1],
    [-1, 0.5, 0.5, 1, 1, 0.5, 0.5, -1],
    [-1, 0, 0.5, 0, 0, 0.5, 0, -1],
    [-2, -1, -1, -1, -1, -1, -1, -2]
  ],
  'r': [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0.5, 1, 1, 1, 1, 1, 1, 0.5],
    [-0.5, 0, 0, 0, 0, 0, 0, -0.5],
    [-0.5, 0, 0, 0, 0, 0, 0, -0.5],
    [-0.5, 0, 0, 0, 0, 0, 0, -0.5],
    [-0.5, 0, 0, 0, 0, 0, 0, -0.5],
    [-0.5, 0, 0, 0, 0, 0, 0, -0.5],
    [0, 0, 0, 0.5, 0.5, 0, 0, 0]
  ],
  'q': [
    [-2, -1, -1, -0.5, -0.5, -1, -1, -2],
    [-1, 0, 0, 0, 0, 0, 0, -1],
    [-1, 0, 0.5, 0.5, 0.5, 0.5, 0, -1],
    [-0.5, 0, 0.5, 0.5, 0.5, 0.5, 0, -0.5],
    [0, 0, 0.5, 0.5, 0.5, 0.5, 0, -0.5],
    [-1, 0.5, 0.5, 0.5, 0.5, 0.5, 0, -1],
    [-1, 0, 0.5, 0, 0, 0, 0, -1],
    [-2, -1, -1, -0.5, -0.5, -1, -1, -2]
  ],
  'k': [
    [-3, -4, -4, -5, -5, -4, -4, -3],
    [-3, -4, -4, -5, -5, -4, -4, -3],
    [-3, -4, -4, -5, -5, -4, -4, -3],
    [-3, -4, -4, -5, -5, -4, -4, -3],
    [-3, -4, -4, -5, -5, -4, -4, -3],
    [-3, -4, -4, -5, -5, -4, -4, -3],
    [-2, -3, -3, -4, -4, -3, -3, -2],
    [2, 2, 2, -4, -4, 2, 2, 2]
  ]
};

export const evaluateBoard = (board: (Piece | null)[][], color: Color): number => {
  let score = 0;
  
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece) continue;
      
      const pieceValue = PIECE_VALUES[piece.type];
      let positionValue = 0;
      
      if (piece.type in POSITION_VALUES) {
        const positionTable = POSITION_VALUES[piece.type];
        if (piece.color === 'w') {
          positionValue = positionTable[7 - row][col]; // Flip for white
        } else {
          positionValue = positionTable[row][col];
        }
      }
      
      const totalValue = pieceValue + positionValue * 0.1;
      score += piece.color === color ? totalValue : -totalValue;
    }
  }
  
  return score;
};

export const minimax = (
  board: (Piece | null)[][],
  depth: number,
  alpha: number,
  beta: number,
  maximizingPlayer: boolean,
  color: Color,
  castlingRights?: { w: { kingside: boolean; queenside: boolean }; b: { kingside: boolean; queenside: boolean } },
  lastMove?: Move
): { score: number; move?: Move } => {
  if (depth === 0) {
    return { score: evaluateBoard(board, color) };
  }
  
  const currentColor = maximizingPlayer ? color : (color === 'w' ? 'b' : 'w');
  const allMoves: { from: Square; to: Square }[] = [];
  
  // Generate all possible moves
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === currentColor) {
        const moves = getValidMoves(board, { row: r, col: c }, castlingRights, lastMove);
        moves.forEach(m => allMoves.push({ from: { row: r, col: c }, to: m }));
      }
    }
  }
  
  if (allMoves.length === 0) {
    if (isCheck(board, currentColor)) {
      // Checkmate
      return { score: maximizingPlayer ? -10000 : 10000 };
    } else {
      // Stalemate
      return { score: 0 };
    }
  }
  
  let bestMove: Move | undefined;
  
  if (maximizingPlayer) {
    let maxEval = -Infinity;
    
    for (const move of allMoves) {
      const moveObj: Move = { 
        from: move.from, 
        to: move.to, 
        piece: board[move.from.row][move.from.col] || undefined 
      };
      const newBoard = makeMove(board, moveObj);
      const result = minimax(newBoard, depth - 1, alpha, beta, false, color, castlingRights, moveObj);
      
      if (result.score > maxEval) {
        maxEval = result.score;
        bestMove = moveObj;
      }
      
      alpha = Math.max(alpha, result.score);
      if (beta <= alpha) {
        break; // Alpha-beta pruning
      }
    }
    
    return { score: maxEval, move: bestMove };
  } else {
    let minEval = Infinity;
    
    for (const move of allMoves) {
      const moveObj: Move = { 
        from: move.from, 
        to: move.to, 
        piece: board[move.from.row][move.from.col] || undefined 
      };
      const newBoard = makeMove(board, moveObj);
      const result = minimax(newBoard, depth - 1, alpha, beta, true, color, castlingRights, moveObj);
      
      if (result.score < minEval) {
        minEval = result.score;
        bestMove = moveObj;
      }
      
      beta = Math.min(beta, result.score);
      if (beta <= alpha) {
        break; // Alpha-beta pruning
      }
    }
    
    return { score: minEval, move: bestMove };
  }
};

export const getBestMove = (
  board: (Piece | null)[][],
  color: Color,
  difficulty: 'easy' | 'medium' | 'hard' = 'medium',
  castlingRights?: { w: { kingside: boolean; queenside: boolean }; b: { kingside: boolean; queenside: boolean } },
  lastMove?: Move
): Move | null => {
  const depth = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3;
  
  const result = minimax(board, depth, -Infinity, Infinity, true, color, castlingRights, lastMove);
  return result.move || null;
};
