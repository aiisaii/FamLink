# Assets Directory

This directory contains app assets like icons, images, and splash screens.

## Required Assets

- `icon.png` - App icon (1024x1024)
- `splash.png` - Splash screen (1242x2436)
- `adaptive-icon.png` - Android adaptive icon (1024x1024)
- `favicon.png` - Web favicon (32x32)

## Asset Specifications

### App Icon
- Size: 1024x1024 pixels
- Format: PNG
- Background: Transparent or solid color
- Design: Simple, recognizable, works at small sizes

### Splash Screen
- Size: 1242x2436 pixels (iPhone X dimensions)
- Format: PNG
- Content: App logo and name
- Safe area: Keep important content within safe margins

### Adaptive Icon
- Size: 1024x1024 pixels
- Format: PNG
- Design: Works with Android's adaptive icon system
- Foreground: Main icon content
- Background: Solid color or simple pattern

## Generating Assets

You can use tools like:
- [Expo Asset Generator](https://github.com/expo/expo-asset-generator)
- [Figma](https://figma.com) for design
- [Canva](https://canva.com) for simple graphics

## Notes

- All assets should be optimized for mobile
- Keep file sizes reasonable (< 1MB for images)
- Test how assets look on different screen sizes
- Consider dark mode variants if needed
