// filepath: src/utils/chessNotation.ts
import type { Piece, Square, Move, Color } from '../types/chess';

const PIECE_SYMBOLS: Record<string, string> = {
  'k': 'K', 'q': 'Q', 'r': 'R', 'b': 'B', 'n': 'N', 'p': ''
};

const FILES = 'abcdefgh';
const RANKS = '87654321';

export const squareToNotation = (square: Square): string => {
  return FILES[square.col] + RANKS[square.row];
};

export const moveToAlgebraicNotation = (
  move: Move,
  board: (Piece | null)[][],
  isCheck: boolean,
  isCheckmate: boolean,
  isCapture: boolean,
  isEnPassant: boolean,
  isCastling: 'kingside' | 'queenside' | null
): string => {
  // Castling
  if (isCastling) {
    return isCastling === 'kingside' ? 'O-O' : 'O-O-O';
  }

  const piece = move.piece;
  if (!piece) return '';

  const pieceSymbol = PIECE_SYMBOLS[piece.type];
  const toSquare = squareToNotation(move.to);
  
  let notation = pieceSymbol;

  // Handle pawn moves
  if (piece.type === 'p') {
    if (isCapture || isEnPassant) {
      // For pawn captures, include the file
      notation = FILES[move.from.col];
    }
    // For normal pawn moves, just the destination
    notation += toSquare;
  } else {
    // For pieces, we might need to disambiguate if multiple pieces can move to the same square
    // For simplicity, we'll just use piece + destination for now
    notation += toSquare;
  }

  // Add capture symbol
  if (isCapture || isEnPassant) {
    if (piece.type === 'p' && !notation.includes('x')) {
      // For pawn captures, ensure we have the file before 'x'
      notation = FILES[move.from.col] + 'x' + toSquare;
    } else if (piece.type !== 'p') {
      notation = notation.slice(0, -2) + 'x' + toSquare;
    } else {
      notation = notation.replace(toSquare, 'x' + toSquare);
    }
  }

  // Add en passant notation
  if (isEnPassant) {
    notation += ' e.p.';
  }

  // Add check or checkmate symbols
  if (isCheckmate) {
    notation += '#';
  } else if (isCheck) {
    notation += '+';
  }

  return notation;
};

export const formatGameHistory = (moves: string[]): string[] => {
  const formattedMoves: string[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    const moveNumber = Math.floor(i / 2) + 1;
    const whiteMove = moves[i] || '';
    const blackMove = moves[i + 1] || '';
    
    if (blackMove) {
      formattedMoves.push(`${moveNumber}. ${whiteMove} ${blackMove}`);
    } else if (whiteMove) {
      formattedMoves.push(`${moveNumber}. ${whiteMove}`);
    }
  }
  return formattedMoves;
};
