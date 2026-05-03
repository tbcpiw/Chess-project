export interface Emoji {
  id: string;
  emoji: string;
  label: string;
  category: 'taunt' | 'reaction' | 'encouragement' | 'mistake' | 'strategy';
}

export const EMOJI_CLOUD_ICON = '☁️';

export const EMOJIS: Emoji[] = [
  // Taunts
  { id: 'evil-laugh', emoji: '😈', label: 'Evil Laugh', category: 'taunt' },
  { id: 'smirk', emoji: '😏', label: 'Smirk', category: 'taunt' },
  { id: 'thinking', emoji: '🤔', label: 'Thinking', category: 'taunt' },

  // Reactions
  { id: 'scared', emoji: '😱', label: 'Scared', category: 'reaction' },
  { id: 'shocked', emoji: '😲', label: 'Shocked', category: 'reaction' },
  { id: 'angry', emoji: '😠', label: 'Angry', category: 'reaction' },
  { id: 'laugh', emoji: '😂', label: 'Laugh', category: 'reaction' },

  // Encouragement
  { id: 'cool', emoji: '😎', label: 'Cool', category: 'encouragement' },
  { id: 'fire', emoji: '🔥', label: 'Fire', category: 'encouragement' },
  { id: 'star', emoji: '⭐', label: 'Star', category: 'encouragement' },

  // Mistakes
  { id: 'oops', emoji: '😬', label: 'Oops', category: 'mistake' },
  { id: 'sad', emoji: '😢', label: 'Sad', category: 'mistake' },
  { id: 'panic', emoji: '😰', label: 'Panic', category: 'mistake' },

  // Strategy
  { id: 'crown', emoji: '👑', label: 'King Move', category: 'strategy' },
  { id: 'knight', emoji: '🐴', label: 'Knight Move', category: 'strategy' },
  { id: 'checkmate', emoji: '♔', label: 'Checkmate', category: 'strategy' },
];

export const AI_EMOJI_REACTIONS: Record<string, string[]> = {
  'great-move': ['🔥', '😱', '⭐', '😎'],
  'good-move': ['✅', '👍', '💡'],
  'mistake': ['😈', '😏', '😂', '🤔'],
  'blunder': ['😈', '😏', '💀'],
  'excellent': ['🔥', '⭐', '👑'],
  'mistake-capture': ['😬', '😢', '😰'],
};
