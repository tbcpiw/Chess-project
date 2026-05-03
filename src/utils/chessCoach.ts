// filepath: src/utils/chessCoach.ts
import type { Piece, Square, Color, Move } from '../types/chess';
import { getValidMoves, makeMove, isCheck, isCheckmate } from './chessLogic';
import { evaluateBoard } from './chessAI';
import { minimax } from './chessAI';

export interface MoveAnalysis {
  move: Move;
  evaluation: number;
  category: 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';
  explanation: string;
  betterAlternatives: Move[];
  wasBestMove: boolean;
}

export interface GameAnalysis {
  overall: {
    averageAccuracy: number;
    totalMistakes: number;
    keyMoments: number;
    grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  };
  moves: MoveAnalysis[];
  summary: string;
  recommendations: string[];
}

const CATEGORIZE_MOVE = (evaluation: number, bestEvaluation: number): MoveAnalysis['category'] => {
  const difference = bestEvaluation - evaluation;
  
  if (difference <= 0.1) return 'excellent';
  if (difference <= 0.5) return 'good';
  if (difference <= 1.0) return 'inaccuracy';
  if (difference <= 2.0) return 'mistake';
  return 'blunder';
};

const GET_EXPLANATION = (category: MoveAnalysis['category'], piece: string, from: Square, to: Square): string => {
  const pieceName = piece === 'p' ? 'pawn' : 
                   piece === 'n' ? 'knight' :
                   piece === 'b' ? 'bishop' :
                   piece === 'r' ? 'rook' :
                   piece === 'q' ? 'queen' : 'king';
  
  const moveNotation = `${pieceName} to ${String.fromCharCode(97 + to.col)}${8 - to.row}`;
  
  switch (category) {
    case 'excellent':
      return `Excellent move! ${moveNotation} was the best possible move in this position.`;
    case 'good':
      return `Good move. ${moveNotation} maintains a solid position.`;
    case 'inaccuracy':
      return `Inaccuracy. ${moveNotation} is acceptable, but there were better options available.`;
    case 'mistake':
      return `Mistake. ${moveNotation} weakens your position significantly.`;
    case 'blunder':
      return `Blunder! ${moveNotation} is a serious error that could cost you the game.`;
    default:
      return `${moveNotation}`;
  }
};

const GET_RECOMMENDATIONS = (analysis: GameAnalysis): string[] => {
  const recommendations: string[] = [];
  
  if (analysis.overall.totalMistakes > 5) {
    recommendations.push("Focus on basic tactics - look for captures, checks, and threats before moving.");
  }
  
  if (analysis.overall.averageAccuracy < 70) {
    recommendations.push("Take more time to evaluate positions. Consider your opponent's best responses.");
  }
  
  if (analysis.moves.some(m => m.category === 'blunder')) {
    recommendations.push("Always double-check for hanging pieces and tactical opportunities before moving.");
  }
  
  if (analysis.overall.keyMoments < 2) {
    recommendations.push("Study tactical patterns to recognize critical moments in games.");
  }
  
  recommendations.push("Review your games regularly to identify recurring mistakes.");
  recommendations.push("Practice tactical puzzles to improve pattern recognition.");
  
  return recommendations;
};

export const analyzeMove = (
  board: (Piece | null)[][],
  move: Move,
  color: Color,
  castlingRights?: { w: { kingside: boolean; queenside: boolean }; b: { kingside: boolean; queenside: boolean } },
  lastMove?: Move
): MoveAnalysis => {
  // Get all valid moves for the current position
  const allMoves: { from: Square; to: Square }[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color) {
        const moves = getValidMoves(board, { row: r, col: c }, castlingRights, lastMove);
        moves.forEach(m => allMoves.push({ from: { row: r, col: c }, to: m }));
      }
    }
  }

  if (allMoves.length === 0) {
    return {
      move,
      evaluation: -10000,
      category: 'blunder',
      explanation: 'No legal moves available.',
      betterAlternatives: [],
      wasBestMove: false
    };
  }

  // Find the best move using minimax
  const bestMoveResult = minimax(board, 2, -Infinity, Infinity, true, color, castlingRights, lastMove);
  const bestEvaluation = bestMoveResult.score;

  // Evaluate the actual move
  const newBoard = makeMove(board, move);
  const moveEvaluation = evaluateBoard(newBoard, color);

  // Find better alternatives
  const betterAlternatives: Move[] = [];
  for (const possibleMove of allMoves) {
    if (possibleMove.from.row === move.from.row && 
        possibleMove.from.col === move.from.col && 
        possibleMove.to.row === move.to.row && 
        possibleMove.to.col === move.to.col) {
      continue; // Skip the actual move
    }

    const moveObj: Move = { 
      from: possibleMove.from, 
      to: possibleMove.to, 
      piece: board[possibleMove.from.row][possibleMove.from.col] || undefined 
    };
    
    const testBoard = makeMove(board, moveObj);
    const evaluation = evaluateBoard(testBoard, color);
    
    if (evaluation > moveEvaluation) {
      betterAlternatives.push(moveObj);
    }
  }

  // Sort alternatives by evaluation (best first)
  betterAlternatives.sort((a, b) => {
    const boardA = makeMove(board, a);
    const boardB = makeMove(board, b);
    return evaluateBoard(boardB, color) - evaluateBoard(boardA, color);
  });

  const category = CATEGORIZE_MOVE(moveEvaluation, bestEvaluation);
  const piece = move.piece || { type: 'p', color };
  
  return {
    move,
    evaluation: moveEvaluation,
    category,
    explanation: GET_EXPLANATION(category, piece.type, move.from, move.to),
    betterAlternatives: betterAlternatives.slice(0, 3), // Top 3 alternatives
    wasBestMove: Math.abs(moveEvaluation - bestEvaluation) <= 0.1
  };
};

export const analyzeGame = (
  moves: Move[],
  initialBoard: (Piece | null)[][],
  playerColor: Color
): GameAnalysis => {
  const moveAnalyses: MoveAnalysis[] = [];
  let currentBoard = initialBoard.map(row => [...row]);
  let totalEvaluation = 0;
  let mistakes = 0;
  let keyMoments = 0;

  // Analyze each move
  for (let i = 0; i < moves.length; i++) {
    const move = moves[i];
    
    // Only analyze player's moves - check actual piece color
    if (move.piece && move.piece.color === playerColor) {
      const analysis = analyzeMove(currentBoard, move, move.piece.color);
      moveAnalyses.push(analysis);
      totalEvaluation += analysis.evaluation;
      
      if (analysis.category === 'mistake' || analysis.category === 'blunder') {
        mistakes++;
      }
      
      if (analysis.category === 'excellent' || analysis.category === 'blunder') {
        keyMoments++;
      }
    }
    
    // Apply the move to continue analysis
    currentBoard = makeMove(currentBoard, move);
  }

  const averageAccuracy = moveAnalyses.length > 0 ? 
    Math.max(0, 100 - (mistakes / moveAnalyses.length) * 100) : 0;

  // Calculate overall grade
  let grade: GameAnalysis['overall']['grade'];
  if (averageAccuracy >= 95) grade = 'A+';
  else if (averageAccuracy >= 90) grade = 'A';
  else if (averageAccuracy >= 80) grade = 'B';
  else if (averageAccuracy >= 70) grade = 'C';
  else if (averageAccuracy >= 60) grade = 'D';
  else grade = 'F';

  // Generate summary
  const summary = `You played ${moves.length} moves with ${averageAccuracy.toFixed(1)}% accuracy. 
    You made ${mistakes} mistake${mistakes !== 1 ? 's' : ''} and had ${keyMoments} key moment${keyMoments !== 1 ? 's' : ''}. 
    Overall grade: ${grade}`;

  const recommendations = GET_RECOMMENDATIONS({
    overall: { averageAccuracy, totalMistakes: mistakes, keyMoments, grade },
    moves: moveAnalyses,
    summary,
    recommendations: []
  });

  return {
    overall: {
      averageAccuracy,
      totalMistakes: mistakes,
      keyMoments,
      grade
    },
    moves: moveAnalyses,
    summary,
    recommendations
  };
};

export const getPositionTips = (board: (Piece | null)[][], color: Color): string[] => {
  const tips: string[] = [];
  const evaluation = evaluateBoard(board, color);
  
  // Material balance
  let materialDiff = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        const value = piece.type === 'p' ? 1 : 
                     piece.type === 'n' || piece.type === 'b' ? 3 :
                     piece.type === 'r' ? 5 :
                     piece.type === 'q' ? 9 : 0;
        materialDiff += piece.color === color ? value : -value;
      }
    }
  }

  if (materialDiff > 0) {
    tips.push("You have a material advantage. Consider simplifying the position.");
  } else if (materialDiff < 0) {
    tips.push("You're down in material. Look for tactical complications.");
  }

  // King safety
  const kingPos = findKing(board, color);
  if (kingPos && isKingSafe(board, kingPos, color)) {
    tips.push("Your king appears safe. Consider aggressive play.");
  } else {
    tips.push("Be careful about king safety. Consider defensive moves.");
  }

  // Center control
  const centerControl = evaluateCenterControl(board, color);
  if (centerControl > 0) {
    tips.push("You have good center control. Maintain your advantage.");
  } else {
    tips.push("Fight for center control with your pawns and pieces.");
  }

  return tips;
};

const findKing = (board: (Piece | null)[][], color: Color): Square | null => {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.type === 'k' && piece.color === color) {
        return { row: r, col: c };
      }
    }
  }
  return null;
};

const isKingSafe = (board: (Piece | null)[][], kingPos: Square, color: Color): boolean => {
  // Simplified king safety check
  const enemyColor = color === 'w' ? 'b' : 'w';
  
  // Check if enemy pieces are attacking near the king
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const r = kingPos.row + dr;
      const c = kingPos.col + dc;
      if (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const piece = board[r][c];
        if (piece && piece.color === enemyColor) {
          // Simple check - if enemy pieces are close, king might be in danger
          if (piece.type === 'q' || piece.type === 'r' || piece.type === 'n') {
            return false;
          }
        }
      }
    }
  }
  return true;
};

const evaluateCenterControl = (board: (Piece | null)[][], color: Color): number => {
  let score = 0;
  const centerSquares = [
    {row: 3, col: 3}, {row: 3, col: 4}, {row: 4, col: 3}, {row: 4, col: 4}
  ];
  
  for (const square of centerSquares) {
    const piece = board[square.row][square.col];
    if (piece) {
      score += piece.color === color ? 1 : -1;
    }
  }
  
  return score;
};
