import React, { useEffect, useState } from 'react';
import './EmojiPopup.css';

interface EmojiPopupProps {
  emoji: string;
  position?: { top: number; left: number };
}

const EmojiPopup: React.FC<EmojiPopupProps> = ({ emoji, position = { top: 50, left: 50 } }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  if (!isVisible) return null;

  return (
    <div
      className="emoji-popup-display"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
      }}
    >
      <span className="emoji-large">{emoji}</span>
    </div>
  );
};

export default EmojiPopup;
