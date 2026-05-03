import React, { useState, useCallback } from 'react';
import EmojiPopup from './EmojiPopup';
import './EmojiContainer.css';

interface ReceivedEmoji {
  id: string;
  emoji: string;
  position: { top: number; left: number };
}

export interface EmojiContainerHandle {
  displayEmoji: (emoji: string, position?: { top: number; left: number }) => void;
}

const EmojiContainer = React.forwardRef<EmojiContainerHandle>((props, ref) => {
  const [emojis, setEmojis] = useState<ReceivedEmoji[]>([]);
//   const justForCommit = 0;

  const displayEmoji = useCallback((emoji: string, position?: { top: number; left: number }) => {
    const id = Math.random().toString(36).substr(2, 9);
    const randomPosition = position || {
      top: Math.random() * 200 + 100,
      left: Math.random() * 300 + 50,
    };

    setEmojis((prev) => [...prev, { id, emoji, position: randomPosition }]);

    // Auto remove after animation completes
    setTimeout(() => {
      setEmojis((prev) => prev.filter((e) => e.id !== id));
    }, 2500);
  }, []);

  React.useImperativeHandle(ref, () => ({
    displayEmoji,
  }));

  return (
    <div className="emoji-container">
      {emojis.map((emojiData) => (
        <EmojiPopup
          key={emojiData.id}
          emoji={emojiData.emoji}
          position={emojiData.position}
        />
      ))}
    </div>
  );
});

EmojiContainer.displayName = 'EmojiContainer';

export default EmojiContainer;
