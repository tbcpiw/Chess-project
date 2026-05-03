// filepath: src/components/InterviewMode.tsx
import React, { useState, useEffect } from 'react';
import type { Color, GameMode } from '../types/chess';
import './InterviewMode.css';

interface InterviewQuestion {
  id: string;
  company: string;
  position: string;
  question: string;
  category: 'algorithm' | 'system-design' | 'behavioral' | 'problem-solving';
  difficulty: 'easy' | 'medium' | 'hard';
  timeLimit: number; // in minutes
  chessPuzzle: {
    description: string;
    solution: string;
    hint: string;
  };
}

interface InterviewModeProps {
  isVisible: boolean;
  onClose: () => void;
  onStartGame: (mode: GameMode, interviewData: InterviewQuestion) => void;
}

const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'google-algo-1',
    company: 'Google',
    position: 'Software Engineer',
    question: 'Design an algorithm to find the shortest path between two chess pieces on a board with obstacles.',
    category: 'algorithm',
    difficulty: 'medium',
    timeLimit: 45,
    chessPuzzle: {
      description: 'White to move. Find the most efficient path for the knight to reach the target square.',
      solution: 'Nf3-g5-h7-f6-d4-b3-a1-c2-e3-g4-h6-f7',
      hint: 'Think about the knight\'s L-shaped movement pattern and plan your route carefully.'
    }
  },
  {
    id: 'facebook-system-1',
    company: 'Meta',
    position: 'Product Manager',
    question: 'How would you design a chess platform to handle 1 million concurrent games?',
    category: 'system-design',
    difficulty: 'hard',
    timeLimit: 60,
    chessPuzzle: {
      description: 'Black to move. This position represents a system bottleneck - find the key move to resolve it.',
      solution: 'Qd4+ forcing the king to move and opening up the position',
      hint: 'Look for forcing moves that simplify the complexity.'
    }
  },
  {
    id: 'amazon-behavioral-1',
    company: 'Amazon',
    position: 'Technical Program Manager',
    question: 'Tell me about a time you had to optimize a complex system under pressure.',
    category: 'behavioral',
    difficulty: 'medium',
    timeLimit: 30,
    chessPuzzle: {
      description: 'White to move and win. This tests your ability to find the winning sequence.',
      solution: 'Qh7# checkmate',
      hint: 'Look for the most direct path to victory.'
    }
  },
  {
    id: 'apple-algo-2',
    company: 'Apple',
    position: 'iOS Engineer',
    question: 'Implement a chess move validator using object-oriented principles.',
    category: 'algorithm',
    difficulty: 'hard',
    timeLimit: 50,
    chessPuzzle: {
      description: 'Black to move. Validate that this move is legal and find the best response.',
      solution: 'Bxf2+ exposing the white king',
      hint: 'Consider all piece movements and capture possibilities.'
    }
  },
  {
    id: 'microsoft-problem-1',
    company: 'Microsoft',
    position: 'Cloud Engineer',
    question: 'How would you scale a chess AI service to handle enterprise customers?',
    category: 'problem-solving',
    difficulty: 'medium',
    timeLimit: 40,
    chessPuzzle: {
      description: 'White to move. Find the optimal move that balances attack and defense.',
      solution: 'Rd1 pinning the queen to the king',
      hint: 'Look for tactical opportunities that create multiple threats.'
    }
  }
];

const InterviewMode: React.FC<InterviewModeProps> = ({ isVisible, onClose, onStartGame }) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'algorithm' | 'system-design' | 'behavioral' | 'problem-solving'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [selectedCompany, setSelectedCompany] = useState<string>('all');
  const [currentQuestion, setCurrentQuestion] = useState<InterviewQuestion | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const companies = [...new Set(INTERVIEW_QUESTIONS.map(q => q.company))];
  
  const filteredQuestions = INTERVIEW_QUESTIONS.filter(question => {
    const categoryMatch = selectedCategory === 'all' || question.category === selectedCategory;
    const difficultyMatch = selectedDifficulty === 'all' || question.difficulty === selectedDifficulty;
    const companyMatch = selectedCompany === 'all' || question.company === selectedCompany;
    return categoryMatch && difficultyMatch && companyMatch;
  });

  const handleStartInterview = (question: InterviewQuestion) => {
    setCurrentQuestion(question);
    setShowDetails(true);
  };

  const handleStartGame = () => {
    if (currentQuestion) {
      onStartGame('InterviewMode', currentQuestion);
      onClose();
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'algorithm': return '#3498db';
      case 'system-design': return '#9b59b6';
      case 'behavioral': return '#2ecc71';
      case 'problem-solving': return '#f39c12';
      default: return '#95a5a6';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '#27ae60';
      case 'medium': return '#f39c12';
      case 'hard': return '#e74c3c';
      default: return '#95a5a6';
    }
  };

  const formatTime = (minutes: number) => {
    return `${minutes} min`;
  };

  if (!isVisible) return null;

  if (showDetails && currentQuestion) {
    return (
      <div className="interview-details-overlay">
        <div className="interview-details-modal">
          <div className="details-header">
            <h2>🎯 Interview Challenge</h2>
            <button className="close-btn" onClick={() => setShowDetails(false)}>×</button>
          </div>

          <div className="company-header">
            <div className="company-info">
              <h3>{currentQuestion.company}</h3>
              <p>{currentQuestion.position}</p>
            </div>
            <div className="question-meta">
              <span className="category" style={{ backgroundColor: getCategoryColor(currentQuestion.category) }}>
                {currentQuestion.category}
              </span>
              <span className="difficulty" style={{ backgroundColor: getDifficultyColor(currentQuestion.difficulty) }}>
                {currentQuestion.difficulty}
              </span>
              <span className="time">⏱️ {formatTime(currentQuestion.timeLimit)}</span>
            </div>
          </div>

          <div className="question-section">
            <h4>📋 Interview Question</h4>
            <div className="question-box">
              <p>{currentQuestion.question}</p>
            </div>
          </div>

          <div className="chess-puzzle-section">
            <h4>♟️ Related Chess Puzzle</h4>
            <div className="puzzle-box">
              <p><strong>Puzzle:</strong> {currentQuestion.chessPuzzle.description}</p>
              <details className="puzzle-hints">
                <summary>💡 Hint</summary>
                <p>{currentQuestion.chessPuzzle.hint}</p>
              </details>
              <details className="puzzle-solution">
                <summary>🎯 Solution</summary>
                <p>{currentQuestion.chessPuzzle.solution}</p>
              </details>
            </div>
          </div>

          <div className="interview-tips">
            <h4>💡 Interview Tips</h4>
            <ul>
              <li>Think aloud - explain your thought process clearly</li>
              <li>Consider edge cases and constraints</li>
              <li>Discuss trade-offs between different approaches</li>
              <li>Ask clarifying questions if needed</li>
              <li>Manage your time effectively</li>
            </ul>
          </div>

          <div className="action-buttons">
            <button className="start-interview-btn" onClick={handleStartGame}>
              🚀 Start Interview Challenge
            </button>
            <button className="back-btn" onClick={() => setShowDetails(false)}>
              ← Back to Questions
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="interview-mode-overlay">
      <div className="interview-mode-modal">
        <div className="interview-header">
          <h2>🎯 Interview Prep Chess</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="intro-section">
          <h3>Master Your BigTech Interview</h3>
          <p>
            Practice chess puzzles combined with real interview questions from top tech companies. 
            Each challenge tests both your problem-solving skills and chess strategy.
          </p>
          <div className="features">
            <span>🏢 Real Interview Questions</span>
            <span>♟️ Chess Strategy Integration</span>
            <span>⏱️ Timed Challenges</span>
            <span>📊 Performance Tracking</span>
          </div>
        </div>

        <div className="filters-section">
          <div className="filter-group">
            <label>Category:</label>
            <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value as any)}>
              <option value="all">All Categories</option>
              <option value="algorithm">Algorithm</option>
              <option value="system-design">System Design</option>
              <option value="behavioral">Behavioral</option>
              <option value="problem-solving">Problem Solving</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Difficulty:</label>
            <select value={selectedDifficulty} onChange={(e) => setSelectedDifficulty(e.target.value as any)}>
              <option value="all">All Levels</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Company:</label>
            <select value={selectedCompany} onChange={(e) => setSelectedCompany(e.target.value)}>
              <option value="all">All Companies</option>
              {companies.map(company => (
                <option key={company} value={company}>{company}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="questions-grid">
          {filteredQuestions.map((question) => (
            <div key={question.id} className="question-card">
              <div className="card-header">
                <div className="company-logo">
                  <span className="company-name">{question.company}</span>
                  <span className="position">{question.position}</span>
                </div>
                <div className="card-badges">
                  <span className="category-badge" style={{ backgroundColor: getCategoryColor(question.category) }}>
                    {question.category}
                  </span>
                  <span className="difficulty-badge" style={{ backgroundColor: getDifficultyColor(question.difficulty) }}>
                    {question.difficulty}
                  </span>
                </div>
              </div>
              
              <div className="card-content">
                <p className="question-preview">{question.question}</p>
                <div className="puzzle-preview">
                  <span className="puzzle-label">♟️ Chess Puzzle:</span>
                  <span>{question.chessPuzzle.description}</span>
                </div>
              </div>
              
              <div className="card-footer">
                <span className="time-limit">⏱️ {formatTime(question.timeLimit)}</span>
                <button 
                  className="start-btn"
                  onClick={() => handleStartInterview(question)}
                >
                  Start Challenge
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredQuestions.length === 0 && (
          <div className="no-questions">
            <p>No questions match your current filters. Try adjusting your selection.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default InterviewMode;
