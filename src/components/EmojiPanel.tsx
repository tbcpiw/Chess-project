import React, { useState } from 'react';
import { EMOJIS } from '../config/emojis';
import './EmojiPanel.css';

interface EmojiPanelProps {
  onEmojiSelect: (emoji: string) => void;
  isVisible?: boolean;
}

const EmojiPanel: React.FC<EmojiPanelProps> = ({ onEmojiSelect, isVisible = true }) => {
  const [showPanel, setShowPanel] = useState(false);

  if (!isVisible) return null;

  const handleEmojiClick = (emoji: string) => {
    onEmojiSelect(emoji);
    setShowPanel(false);
  };

  return (
    <div className="emoji-panel-container">
      <button
        className="emoji-send-btn"
        onClick={() => setShowPanel(!showPanel)}
        title="Send Emoji"
      >
        Send Emoji
      </button>

      {showPanel && (
        <div className="emoji-popup">
          <div className="emoji-grid">
            {EMOJIS.map((emojiObj) => (
              <button
                key={emojiObj.id}
                className="emoji-btn"
                onClick={() => handleEmojiClick(emojiObj.emoji)}
                title={emojiObj.label}
              >
                {emojiObj.emoji}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmojiPanel;
