# Emoji/Sticker Feature Guide

## Overview
Your chess game now features a Clash Royale-inspired emoji/sticker system! Users can send emojis to express reactions, taunt opponents, or celebrate moves during gameplay.

## Features

### 🎮 Multiplayer Mode
**How to Use:**
1. During a multiplayer game, look for the cloud button (☁️) next to the game info panel
2. Click the cloud button to open the emoji picker
3. Select an emoji from the grid to send it to your opponent
4. The emoji will appear as a large popup animation on their screen

**Available Emojis:**
- **Taunts**: 😈 😏 🤔
- **Reactions**: 😱 😲 😠 😂
- **Encouragement**: 😎 🔥 ⭐
- **Mistakes**: 😬 😢 😰
- **Strategy**: 👑 🐴 ♔

### 🤖 PvE Mode (vs AI)
**How to Use:**
1. During a game against the AI, you can also click the cloud button to send emojis
2. After each of your moves, the AI will automatically respond with an emoji based on your move quality
3. Great moves trigger reactions like 🔥, ⭐, or 😱
4. Mistakes get reactions like 😈, 😏, or 😂
5. Blunders get the most sarcastic reactions like 💀

**AI Reactions:**
- **Excellent Move** (checkmate threat): 🔥 ⭐ 👑
- **Great Move** (strong position): 🔥 ⭐ 😱
- **Good Move**: ✅ 👍 💡
- **Mistake** (bad position): 😈 😏 😂
- **Blunder** (losing move): 😈 🤣 💀

## Design Features
- **Smooth Animations**: Emojis bounce and rise with a fade-out effect
- **Auto-Dismiss**: Emojis automatically disappear after 2 seconds
- **Responsive**: Works on all screen sizes
- **Theme Support**: Works in both light and dark modes
- **Real-time**: Instant delivery in multiplayer games

## Technical Details

### Components
- **EmojiPanel**: Cloud button and emoji picker dropdown
- **EmojiPopup**: Individual emoji animation display
- **EmojiContainer**: Manages multiple emoji displays simultaneously

### Move Evaluation System
The AI evaluates moves based on:
- Position score difference
- Piece captures
- Check and checkmate threats
- Overall board advantage

### WebSocket Integration
Multiplayer emojis are sent via WebSocket messages and appear instantly on the opponent's screen.

## Tips & Tricks
- Use taunts strategically to distract or demoralize opponents!
- Celebrate great moves with fire and star emojis
- The AI's emoji reactions reflect your play quality - watch them to improve
- In multiplayer, mixing stickers with your moves adds personality to the game

---

Enjoy the enhanced social experience with Emoji Stickers! 🎉
