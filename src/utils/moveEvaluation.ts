import type { Move, Piece } from '../types/chess';
import { evaluateBoard, minimax } from './chessAI';
import { makeMove, isCheckmate, isCheck } from './chessLogic';

export type MoveQuality = 'excellent' | 'great' | 'good' | 'decent' | 'mistake' | 'blunder';

interface MoveEvaluation {
  quality: MoveQuality;
  scoreDifference: number;
  isCaptureMove: boolean;
  isCheckMove: boolean;
  isCheckmateThreat: boolean;
}

const PIECE_VALUES: Record<string, number> = {
  'p': 1,
  'n': 3,
  'b': 3,
  'r': 5,
  'q': 9,
  'k': 0
};

/**
 * Evaluate the quality of a move based on position change and AI analysis
 */
export const evaluateMove = (
  board: (Piece | null)[][],
  move: Move,
  playerColor: string,
  depth: number = 2
): MoveEvaluation => {
  try {
    // Get score before move
    const scoreBefore = evaluateBoard(board, playerColor as any);

    // Make the move
    const newBoard = makeMove(board, move);

    // Get score after move
    const scoreAfter = evaluateBoard(newBoard, playerColor as any);
    const scoreDifference = scoreAfter - scoreBefore;

    // Check if it's a capture move
    const isCaptureMove = !!move.captured;
    const captureValue = move.captured ? PIECE_VALUES[move.captured.type] || 0 : 0;

    // Check if it's a check move
    const opponentColor = playerColor === 'w' ? 'b' : 'w';
    const isCheckMove = isCheck(newBoard, opponentColor as any);

    // Check if it's a checkmate threat
    const isCheckmateThreat = isCheckMove && isCheckmate(newBoard, opponentColor as any);

    // Determine quality based on score difference and special conditions
    let quality: MoveQuality = 'decent';

    if (isCheckmateThreat) {
      quality = 'excellent';
    } else if (isCheckMove) {
      quality = 'great';
    } else if (scoreDifference > 3) {
      quality = 'great';
    } else if (scoreDifference > 1) {
      quality = 'good';
    } else if (scoreDifference > -0.5) {
      quality = 'decent';
    } else if (scoreDifference > -2) {
      quality = 'mistake';
    } else {
      quality = 'blunder';
    }

    // Adjust quality for captures
    if (isCaptureMove && captureValue > 1) {
      if (scoreDifference < -1) {
        quality = 'mistake'; // Bad capture
      } else if (quality === 'decent' || quality === 'good') {
        quality = 'good'; // Reasonable capture
      }
    }

    return {
      quality,
      scoreDifference,
      isCaptureMove,
      isCheckMove,
      isCheckmateThreat,
    };
  } catch (error) {
    console.error('Error evaluating move:', error);
    return {
      quality: 'decent',
      scoreDifference: 0,
      isCaptureMove: !!move.captured,
      isCheckMove: false,
      isCheckmateThreat: false,
    };
  }
};

/**
 * Get emoji suggestion based on move quality
 */
export const getEmojiForMove = (quality: MoveQuality): string[] => {
  const emojiMap: Record<MoveQuality, string[]> = {
    excellent: ['🔥', '⭐', '😱', '👑'],
    great: ['🔥', '⭐', '😲'],
    good: ['✅', '👍', '💡'],
    decent: [],
    mistake: ['😈', '😏', '😂'],
    blunder: ['😈', '🤣', '💀'],
  };

  return emojiMap[quality] || [];
};

/**
 * Get random emoji from array
 */
export const getRandomEmoji = (emojis: string[]): string | null => {
  if (emojis.length === 0) return null;
  return emojis[Math.floor(Math.random() * emojis.length)];
};
