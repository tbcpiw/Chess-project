// filepath: src/utils/chessLogic.ts
import type { Piece, Square, Color, Move } from '../types/chess';

export const INITIAL_BOARD_SETUP: (Piece | null)[][] = [
  [
    { type: 'r', color: 'b' }, { type: 'n', color: 'b' }, { type: 'b', color: 'b' }, { type: 'q', color: 'b' },
    { type: 'k', color: 'b' }, { type: 'b', color: 'b' }, { type: 'n', color: 'b' }, { type: 'r', color: 'b' }
  ],
  [
    { type: 'p', color: 'b' }, { type: 'p', color: 'b' }, { type: 'p', color: 'b' }, { type: 'p', color: 'b' },
    { type: 'p', color: 'b' }, { type: 'p', color: 'b' }, { type: 'p', color: 'b' }, { type: 'p', color: 'b' }
  ],
  Array(8).fill(null),
  Array(8).fill(null),
  Array(8).fill(null),
  Array(8).fill(null),
  [
    { type: 'p', color: 'w' }, { type: 'p', color: 'w' }, { type: 'p', color: 'w' }, { type: 'p', color: 'w' },
    { type: 'p', color: 'w' }, { type: 'p', color: 'w' }, { type: 'p', color: 'w' }, { type: 'p', color: 'w' }
  ],
  [
    { type: 'r', color: 'w' }, { type: 'n', color: 'w' }, { type: 'b', color: 'w' }, { type: 'q', color: 'w' },
    { type: 'k', color: 'w' }, { type: 'b', color: 'w' }, { type: 'n', color: 'w' }, { type: 'r', color: 'w' }
  ],
];

const isValidPos = (row: number, col: number) => row >= 0 && row < 8 && col >= 0 && col < 8;

const getPawnMoves = (board: (Piece | null)[][], from: Square, color: Color, lastMove?: Move): Square[] => {
  const moves: Square[] = [];
  const direction = color === 'w' ? -1 : 1;
  const startRow = color === 'w' ? 6 : 1;
  
  // Forward move
  const newRow1 = from.row + direction;
  if (isValidPos(newRow1, from.col) && !board[newRow1][from.col]) {
    moves.push({ row: newRow1, col: from.col });
    // Double move from start
    if (from.row === startRow) {
      const newRow2 = from.row + 2 * direction;
      if (isValidPos(newRow2, from.col) && !board[newRow2][from.col]) {
        moves.push({ row: newRow2, col: from.col });
      }
    }
  }
  
  // Normal captures
  [-1, 1].forEach(dc => {
    const newRow = from.row + direction;
    const newCol = from.col + dc;
    if (isValidPos(newRow, newCol)) {
      const target = board[newRow][newCol];
      if (target && target.color !== color) {
        moves.push({ row: newRow, col: newCol });
      }
    }
  });
  
  // En passant capture
  if (lastMove && lastMove.piece && lastMove.piece.type === 'p') {
    const lastMoveFromRow = lastMove.from.row;
    const lastMoveToRow = lastMove.to.row;
    const lastMoveCol = lastMove.to.col;
    
    // Check if last move was a pawn double move
    if (Math.abs(lastMoveFromRow - lastMoveToRow) === 2) {
      const enemyColor = color === 'w' ? 'b' : 'w';
      if (lastMove.piece.color === enemyColor) {
        // Check if current pawn is in the right position for en passant
        if (from.row === (color === 'w' ? 3 : 4) && Math.abs(from.col - lastMoveCol) === 1) {
          const enPassantRow = from.row + direction;
          const enPassantCol = lastMoveCol;
          if (isValidPos(enPassantRow, enPassantCol)) {
            moves.push({ row: enPassantRow, col: enPassantCol });
          }
        }
      }
    }
  }
  
  return moves;
};

const getRookMoves = (board: (Piece | null)[][], from: Square, color: Color): Square[] => {
  const moves: Square[] = [];
  const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  
  directions.forEach(([dr, dc]) => {
    let r = from.row + dr;
    let c = from.col + dc;
    while (isValidPos(r, c)) {
      const target = board[r][c];
      if (!target) {
        moves.push({ row: r, col: c });
      } else {
        if (target.color !== color) {
          moves.push({ row: r, col: c });
        }
        break;
      }
      r += dr;
      c += dc;
    }
  });
  
  return moves;
};

const getBishopMoves = (board: (Piece | null)[][], from: Square, color: Color): Square[] => {
  const moves: Square[] = [];
  const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  
  directions.forEach(([dr, dc]) => {
    let r = from.row + dr;
    let c = from.col + dc;
    while (isValidPos(r, c)) {
      const target = board[r][c];
      if (!target) {
        moves.push({ row: r, col: c });
      } else {
        if (target.color !== color) {
          moves.push({ row: r, col: c });
        }
        break;
      }
      r += dr;
      c += dc;
    }
  });
  
  return moves;
};

const getKnightMoves = (board: (Piece | null)[][], from: Square, color: Color): Square[] => {
  const moves: Square[] = [];
  const offsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  
  offsets.forEach(([dr, dc]) => {
    const r = from.row + dr;
    const c = from.col + dc;
    if (isValidPos(r, c)) {
      const target = board[r][c];
      if (!target || target.color !== color) {
        moves.push({ row: r, col: c });
      }
    }
  });
  
  return moves;
};

const getQueenMoves = (board: (Piece | null)[][], from: Square, color: Color): Square[] => {
  return [...getRookMoves(board, from, color), ...getBishopMoves(board, from, color)];
};

const getKingMoves = (board: (Piece | null)[][], from: Square, color: Color, castlingRights?: { w: { kingside: boolean; queenside: boolean }; b: { kingside: boolean; queenside: boolean } }): Square[] => {
  const moves: Square[] = [];
  const offsets = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  
  offsets.forEach(([dr, dc]) => {
    const r = from.row + dr;
    const c = from.col + dc;
    if (isValidPos(r, c)) {
      const target = board[r][c];
      if (!target || target.color !== color) {
        moves.push({ row: r, col: c });
      }
    }
  });

  // Add castling moves
  if (castlingRights && castlingRights[color]) {
    const kingRow = color === 'w' ? 7 : 0;
    const kingCol = 4;
    
    // Check if king is in starting position
    if (from.row === kingRow && from.col === kingCol) {
      // Kingside castling
      if (castlingRights[color].kingside) {
        const rookCol = 7;
        const rook = board[kingRow][rookCol];
        if (rook && rook.type === 'r' && rook.color === color) {
          // Check if squares between king and rook are empty
          const squaresEmpty = !board[kingRow][5] && !board[kingRow][6];
          // Check if king is not in check and won't pass through check
          const notInCheck = !isCheck(board, color);
          const kingPathSafe = !isCheck(makeMove(board, { from: { row: kingRow, col: kingCol }, to: { row: kingRow, col: 5 } }), color);
          
          if (squaresEmpty && notInCheck && kingPathSafe) {
            moves.push({ row: kingRow, col: 6 });
          }
        }
      }
      
      // Queenside castling
      if (castlingRights[color].queenside) {
        const rookCol = 0;
        const rook = board[kingRow][rookCol];
        if (rook && rook.type === 'r' && rook.color === color) {
          // Check if squares between king and rook are empty
          const squaresEmpty = !board[kingRow][1] && !board[kingRow][2] && !board[kingRow][3];
          // Check if king is not in check and won't pass through check
          const notInCheck = !isCheck(board, color);
          const kingPathSafe = !isCheck(makeMove(board, { from: { row: kingRow, col: kingCol }, to: { row: kingRow, col: 3 } }), color);
          
          if (squaresEmpty && notInCheck && kingPathSafe) {
            moves.push({ row: kingRow, col: 2 });
          }
        }
      }
    }
  }
  
  return moves;
};

const getBasicMoves = (board: (Piece | null)[][], from: Square, castlingRights?: { w: { kingside: boolean; queenside: boolean }; b: { kingside: boolean; queenside: boolean } }, lastMove?: Move): Square[] => {
  const piece = board[from.row][from.col];
  if (!piece) return [];
  
  switch (piece.type) {
    case 'p': return getPawnMoves(board, from, piece.color, lastMove);
    case 'r': return getRookMoves(board, from, piece.color);
    case 'n': return getKnightMoves(board, from, piece.color);
    case 'b': return getBishopMoves(board, from, piece.color);
    case 'q': return getQueenMoves(board, from, piece.color);
    case 'k': return getKingMoves(board, from, piece.color, castlingRights);
    default: return [];
  }
};

export const getValidMoves = (board: (Piece | null)[][], from: Square, castlingRights?: { w: { kingside: boolean; queenside: boolean }; b: { kingside: boolean; queenside: boolean } }, lastMove?: Move): Square[] => {
  const piece = board[from.row][from.col];
  if (!piece) return [];
  
  const moves = getBasicMoves(board, from, castlingRights, lastMove);
  
  // Filter out moves that would leave king in check
  return moves.filter(move => {
    const isEnPassant = piece.type === 'p' && lastMove && lastMove.piece && lastMove.piece.type === 'p' && 
                       Math.abs(lastMove.from.row - lastMove.to.row) === 2 &&
                       from.row === (piece.color === 'w' ? 3 : 4) && Math.abs(from.col - lastMove.to.col) === 1 &&
                       move.row === (piece.color === 'w' ? lastMove.to.row - 1 : lastMove.to.row + 1) &&
                       move.col === lastMove.to.col;
    
    const moveWithEnPassant: Move = { from, to: move, enPassant: isEnPassant };
    const newBoard = makeMove(board, moveWithEnPassant);
    return !isCheck(newBoard, piece.color);
  });
};

export const makeMove = (board: (Piece | null)[][], move: Move): (Piece | null)[][] => {
  const newBoard = board.map(row => [...row]);
  const piece = newBoard[move.from.row][move.from.col];
  newBoard[move.to.row][move.to.col] = piece;
  newBoard[move.from.row][move.from.col] = null;
  
  // Handle castling - move the rook
  if (piece && piece.type === 'k') {
    const row = move.from.row;
    const fromCol = move.from.col;
    const toCol = move.to.col;
    
    // Kingside castling (king moves from col 4 to col 6)
    if (fromCol === 4 && toCol === 6) {
      newBoard[row][5] = newBoard[row][7]; // Move rook from col 7 to col 5
      newBoard[row][7] = null;
    }
    // Queenside castling (king moves from col 4 to col 2)
    else if (fromCol === 4 && toCol === 2) {
      newBoard[row][3] = newBoard[row][0]; // Move rook from col 0 to col 3
      newBoard[row][0] = null;
    }
  }
  
  // Handle en passant capture
  if (piece && piece.type === 'p' && move.enPassant) {
    const capturedRow = piece.color === 'w' ? move.to.row + 1 : move.to.row - 1;
    if (isValidPos(capturedRow, move.to.col)) {
      newBoard[capturedRow][move.to.col] = null; // Remove the captured pawn
    }
  }
  
  return newBoard;
};

export const isCheck = (board: (Piece | null)[][], color: Color): boolean => {
  // Find king position
  let kingPos: Square | null = null;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type === 'k' && p.color === color) {
        kingPos = { row: r, col: c };
        break;
      }
    }
    if (kingPos) break;
  }
  if (!kingPos) return false;
  
  // Check if any enemy piece can attack the king
  const enemyColor = color === 'w' ? 'b' : 'w';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === enemyColor) {
        const moves = getBasicMoves(board, { row: r, col: c });
        if (moves.some(m => m.row === kingPos!.row && m.col === kingPos!.col)) {
          return true;
        }
      }
    }
  }
  return false;
};

export const isCheckmate = (board: (Piece | null)[][], color: Color): boolean => {
  if (!isCheck(board, color)) return false;
  
  // Check if any move can escape check
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color) {
        const basicMoves = getBasicMoves(board, { row: r, col: c });
        for (const move of basicMoves) {
          const newBoard = makeMove(board, { from: { row: r, col: c }, to: move });
          if (!isCheck(newBoard, color)) {
            return false;
          }
        }
      }
    }
  }
  return true;
};

export const isStalemate = (board: (Piece | null)[][], color: Color): boolean => {
  if (isCheck(board, color)) return false;
  
  // Check if any move is available
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color) {
        const basicMoves = getBasicMoves(board, { row: r, col: c });
        for (const move of basicMoves) {
          const newBoard = makeMove(board, { from: { row: r, col: c }, to: move });
          if (!isCheck(newBoard, color)) {
            return false;
          }
        }
      }
    }
  }
  return true;
};

export const isDraw = (board: (Piece | null)[][]): boolean => {
  // Simple draw detection - no pieces other than kings
  let pieces = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]) pieces++;
    }
  }
  return pieces <= 2;
};