# Image Assets for Chess Master

## Recommended Images for Design Enhancement

### Header & Branding
- `logo-light.png` - Logo for light theme (200x50px)
- `logo-dark.png` - Logo for dark theme (200x50px)
- `favicon.ico` - Favicon icon (32x32px)

### Background Patterns
- `bg-pattern-light.jpg` - Subtle pattern for light theme
- `bg-pattern-dark.jpg` - Subtle pattern for dark theme
- `chess-board-bg.jpg` - Chess board background texture

### Premium Store Images
- `pro-banner.jpg` - Premium store banner (800x300px)
- `ai-coach-preview.jpg` - AI Coach feature preview (400x250px)
- `payment-methods.png` - Payment method icons (200x50px)

### Multiplayer Images
- `multiplayer-hero.jpg` - Multiplayer lobby hero (800x400px)
- `room-card-bg.jpg` - Room card background (300x200px)
- `player-avatar-placeholder.png` - Default player avatar (100x100px)

### Chess Piece Sets
- `pieces-classic/` - Classic chess piece set (white/black)
- `pieces-modern/` - Modern chess piece set (white/black)
- `pieces-minimal/` - Minimal chess piece set (white/black)

## How to Use These Images

Replace the emoji placeholders in the code with image paths:

### Example Replacements:
```css
/* Replace emoji with image */
.header-btn::before {
  content: "";
  background-image: url('../assets/images/multiplayer-icon.svg');
  background-size: contain;
  width: 24px;
  height: 24px;
  display: inline-block;
}
```

### Logo Replacement:
```css
.header h1 {
  background-image: url('../assets/images/logo-light.png');
  background-repeat: no-repeat;
  background-size: contain;
  text-indent: -9999px;
  width: 200px;
  height: 50px;
}

body.dark .header h1 {
  background-image: url('../assets/images/logo-dark.png');
}
```

### Background Patterns:
```css
body {
  background-image: url('../assets/images/bg-pattern-light.jpg');
  background-repeat: repeat;
}

body.dark {
  background-image: url('../assets/images/bg-pattern-dark.jpg');
}
```

## Installation Instructions

1. Create the `src/assets/images/` directory structure
2. Add your image files to the appropriate folders
3. Update the CSS classes to use your images instead of emojis
4. Test in both light and dark themes

## Recommended Image Sources

- **Free Stock Photos**: Unsplash, Pexels, Pixabay
- **Icons**: Font Awesome, Material Icons, Heroicons
- **Chess Graphics**: Chess.com, Lichess open assets
- **Patterns**: Subtle Patterns, Heropatterns

## Optimization Tips

- Use WebP format for better compression
- Create multiple sizes for responsive design
- Use lazy loading for large images
- Optimize SVG icons for scalability
