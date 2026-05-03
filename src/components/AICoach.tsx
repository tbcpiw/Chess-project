// filepath: src/components/AICoach.tsx
import React, { useState, useEffect } from 'react';
import { analyzeGame, type GameAnalysis, type MoveAnalysis } from '../utils/chessCoach';
import type { Piece, Move, Color } from '../types/chess';
import './AICoach.css';

interface AICoachProps {
  moves: Move[];
  initialBoard: (Piece | null)[][];
  playerColor: Color;
  isVisible: boolean;
  onClose: () => void;
}

const AICoach: React.FC<AICoachProps> = ({ moves, initialBoard, playerColor, isVisible, onClose }) => {
  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedMove, setSelectedMove] = useState<MoveAnalysis | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'moves' | 'recommendations'>('overview');

  useEffect(() => {
    if (isVisible && moves.length > 0) {
      setIsAnalyzing(true);
      
      // Simulate analysis time for better UX
      setTimeout(() => {
        try {
          const gameAnalysis = analyzeGame(moves, initialBoard, playerColor);
          setAnalysis(gameAnalysis);
        } catch (error) {
          console.error('Analysis failed:', error);
        } finally {
          setIsAnalyzing(false);
        }
      }, 2000);
    }
  }, [isVisible, moves, initialBoard, playerColor]);

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A+': return '#27ae60';
      case 'A': return '#2ecc71';
      case 'B': return '#3498db';
      case 'C': return '#f39c12';
      case 'D': return '#e67e22';
      case 'F': return '#e74c3c';
      default: return '#95a5a6';
    }
  };

  const getCategoryColor = (category: MoveAnalysis['category']) => {
    switch (category) {
      case 'excellent': return '#27ae60';
      case 'good': return '#3498db';
      case 'inaccuracy': return '#f39c12';
      case 'mistake': return '#e67e22';
      case 'blunder': return '#e74c3c';
      default: return '#95a5a6';
    }
  };

  const getCategoryIcon = (category: MoveAnalysis['category']) => {
    switch (category) {
      case 'excellent': return '⭐';
      case 'good': return '✅';
      case 'inaccuracy': return '⚠️';
      case 'mistake': return '❌';
      case 'blunder': return '💀';
      default: return '❓';
    }
  };

  if (!isVisible) return null;

  return (
    <div className="ai-coach-overlay">
      <div className="ai-coach-modal">
        <div className="ai-coach-header">
          <h2>🧠 AI Coach Analysis</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        {isAnalyzing ? (
          <div className="analyzing">
            <div className="spinner"></div>
            <p>Analyzing your game...</p>
            <p className="subtle">This may take a moment as I evaluate each move</p>
          </div>
        ) : analysis ? (
          <div className="ai-coach-content">
            <div className="coach-tabs">
              <button 
                className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                Overview
              </button>
              <button 
                className={`tab ${activeTab === 'moves' ? 'active' : ''}`}
                onClick={() => setActiveTab('moves')}
              >
                Move Analysis
              </button>
              <button 
                className={`tab ${activeTab === 'recommendations' ? 'active' : ''}`}
                onClick={() => setActiveTab('recommendations')}
              >
                Recommendations
              </button>
            </div>

            {activeTab === 'overview' && (
              <div className="overview-tab">
                <div className="grade-section">
                  <div className="grade-display" style={{ color: getGradeColor(analysis.overall.grade) }}>
                    <span className="grade-letter">{analysis.overall.grade}</span>
                    <span className="grade-label">Overall Grade</span>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-value">{analysis.overall.averageAccuracy.toFixed(1)}%</div>
                    <div className="stat-label">Accuracy</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-value">{analysis.overall.totalMistakes}</div>
                    <div className="stat-label">Mistakes</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-value">{analysis.overall.keyMoments}</div>
                    <div className="stat-label">Key Moments</div>
                  </div>
                </div>

                <div className="summary-section">
                  <h3>Game Summary</h3>
                  <p>{analysis.summary}</p>
                </div>
              </div>
            )}

            {activeTab === 'moves' && (
              <div className="moves-tab">
                <h3>Move-by-Move Analysis</h3>
                <div className="moves-list">
                  {analysis.moves.map((moveAnalysis, index) => (
                    <div 
                      key={index}
                      className={`move-analysis ${moveAnalysis.category}`}
                      onClick={() => setSelectedMove(moveAnalysis)}
                    >
                      <div className="move-header">
                        <span className="move-icon">{getCategoryIcon(moveAnalysis.category)}</span>
                        <span className="move-number">Move {index + 1}</span>
                        <span className="move-category">{moveAnalysis.category}</span>
                      </div>
                      <div className="move-explanation">{moveAnalysis.explanation}</div>
                      {moveAnalysis.wasBestMove && (
                        <div className="best-move-badge">Best Move!</div>
                      )}
                    </div>
                  ))}
                </div>

                {selectedMove && (
                  <div className="selected-move-details">
                    <h4>Move Details</h4>
                    <p>{selectedMove.explanation}</p>
                    {selectedMove.betterAlternatives.length > 0 && (
                      <div className="alternatives">
                        <h5>Better Alternatives:</h5>
                        <ul>
                          {selectedMove.betterAlternatives.map((alt, i) => (
                            <li key={i}>
                              {alt.piece?.type === 'p' ? '' : alt.piece?.type.toUpperCase()}{' '}
                              {String.fromCharCode(97 + alt.from.col)}{8 - alt.from.row} → {' '}
                              {String.fromCharCode(97 + alt.to.col)}{8 - alt.to.row}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <button className="close-details" onClick={() => setSelectedMove(null)}>
                      Close
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'recommendations' && (
              <div className="recommendations-tab">
                <h3>Personalized Recommendations</h3>
                <div className="recommendations-list">
                  {analysis.recommendations.map((rec, index) => (
                    <div key={index} className="recommendation-item">
                      <span className="rec-number">{index + 1}</span>
                      <p>{rec}</p>
                    </div>
                  ))}
                </div>

                <div className="study-tips">
                  <h4>📚 Study Tips</h4>
                  <ul>
                    <li>Practice tactical puzzles daily (10-15 minutes)</li>
                    <li>Review your games, especially losses</li>
                    <li>Study basic endgame patterns</li>
                    <li>Learn opening principles instead of memorizing moves</li>
                    <li>Play slower games to improve calculation</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="no-analysis">
            <p>No moves to analyze. Play a game first!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AICoach;
