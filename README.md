<div align="center">

# Chinchillotchi

**A cheerful pixel-art virtual pet. Keep your chinchilla happy!**

![Electron](https://img.shields.io/badge/Electron-37-8a87c8?style=for-the-badge&logo=electron&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-24_LTS-d47a7c?style=for-the-badge&logo=node.js&logoColor=white)
![Pixel Art](https://img.shields.io/badge/Style-Pixel_Art-f891a7?style=for-the-badge)

</div>

---

## 🎮 How to play

1. Press **START**.
2. Check the bubble to see what the chinchilla wants.
3. Press the matching button: +1 point and a bit of life back.
4. Life drains over time and the game speeds up. If the heart runs out, it's game over. Press TRY AGAIN to restart. Your record is saved.

| Bubble | What happens |
|---|---|
| 🍉 Eat | Chinchilla munches happily |
| 💜 Pet | Chinchilla is all smiles |
| 💤 Sleep | The background turns to **night** |
| 🫧 Wash | She gets **dirty** and needs a bath |

**Streaks:** every 3 correct answers in a row raise your bonus (x2, x3... up to x5). A wrong answer costs life and breaks the streak.

**Keys:** `1` `2` `3` `4` press the action buttons, `P` or `Esc` pauses.

## 🚀 Run it

Requires [Node.js](https://nodejs.org) LTS (24 recommended).

```bash
npm install
npm start
```

> ⚠️ If you get `Electron failed to install correctly`, run:
> ```bash
> npm install-scripts approve electron
> npm rebuild electron --foreground-scripts
> ```

## 📦 Build the executable

```bash
npm run make
```

The installer is created in `out/make/`. Build on the platform you're targeting. If it fails with a 7z error, run `npm install-scripts approve electron-winstaller` and `npm rebuild electron-winstaller`.

## 🗂️ Project structure

## 🗂️ Project structure

```
Chinchillotchi/
├── src/
│   ├── main/                  Electron main process
│   │   ├── index.js           Creates the window, handles minimize/close
│   │   └── preload.js         Safe bridge between the window and the main process
│   └── renderer/              The game itself
│       ├── art/               All the pixel art
│       ├── index.html         Rules, pause and game screens
│       ├── index.css          Styles
│       ├── game.js            Game logic
│       └── window-options.js  Minimize and close buttons
├── forge.config.js            Build and installer settings
├── package.json
└── README.md
```

Difficulty and animation speed can be tweaked in the constants at the top of `src/renderer/game.js`.

## 💕 Credits

- Art made by: **fufuxii**
- Font: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) by CodeMan38 ([SIL OFL 1.1](https://openfontlicense.org))
- Built with [Electron](https://www.electronjs.org) and [Electron Forge](https://www.electronforge.io)
