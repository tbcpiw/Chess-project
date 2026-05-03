// filepath: src/components/ChessBoard.tsx
import React from 'react';
import type { Piece, Square } from '../types/chess';
import { isCheck } from '../utils/chessLogic';
import './ChessBoard.css';

interface ChessBoardProps {
  board: (Piece | null)[][];
  selectedSquare: Square | null;
  validMoves: Square[];
  onSquareClick: (row: number, col: number) => void;
}

const PIECE_SYMBOLS: Record<string, string> = {
  'wp': '♙', 'wr': '♖', 'wn': '♘', 'wb': '♗', 'wq': '♕', 'wk': '♔',
  'bp': '♟', 'br': '♜', 'bn': '♞', 'bb': '♝', 'bq': '♛', 'bk': '♚',
};

const ChessBoard: React.FC<ChessBoardProps> = ({
  board,
  selectedSquare,
  validMoves,
  onSquareClick,
}) => {
  const isLight = (row: number, col: number) => (row + col) % 2 === 0;
  const isSelected = (row: number, col: number) =>
    selectedSquare?.row === row && selectedSquare?.col === col;
  const isValidMove = (row: number, col: number) =>
    validMoves.some(m => m.row === row && m.col === col);
  const isInCheck = (row: number, col: number) => {
    const piece = board[row][col];
    return piece && piece.type === 'k' && isCheck(board, piece.color);
  };

  return (
    <div className="chess-board">
      {board.map((row, rowIndex) =>
        row.map((piece, colIndex) => {
          const isSquareLight = isLight(rowIndex, colIndex);
          const selected = isSelected(rowIndex, colIndex);
          const validMove = isValidMove(rowIndex, colIndex);
          const inCheck = isInCheck(rowIndex, colIndex);
          
          let className = 'square';
          if (isSquareLight) className += ' light';
          else className += ' dark';
          if (selected) className += ' selected';
          if (validMove) className += ' valid-move';
          if (inCheck) className += ' in-check';

          return (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={className}
              onClick={() => onSquareClick(rowIndex, colIndex)}
            >
              {piece && (
                <span className={`piece ${piece.color}`}>
                  {PIECE_SYMBOLS[piece.color + piece.type]}
                </span>
              )}
              {validMove && !piece && <div className="move-dot" />}
            </div>
          );
        })
      )}
    </div>
  );
};

export default ChessBoard;