// filepath: src/types/chess.ts
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type Color = 'w' | 'b';

export interface Piece {
  type: PieceType;
  color: Color;
}

export interface Square {
  row: number;
  col: number;
}

export interface Move {
  from: Square;
  to: Square;
  promotion?: PieceType;
  piece?: Piece;
  captured?: Piece;
  enPassant?: boolean;
}

export type GameMode = 'PvP' | 'PvE' | 'InterviewMode' | 'Multiplayer';

export type GameStatus = 'playing' | 'checkmate' | 'draw' | 'stalemate';

export interface GameState {
  board: (Piece | null)[][];
  currentTurn: Color;
  selectedSquare: Square | null;
  validMoves: Square[];
  gameMode: GameMode;
  gameStatus: GameStatus;
  capturedPieces: { w: Piece[]; b: Piece[] };
  moveHistory: string[];
  castlingRights: {
    w: { kingside: boolean; queenside: boolean };
    b: { kingside: boolean; queenside: boolean };
  };
}