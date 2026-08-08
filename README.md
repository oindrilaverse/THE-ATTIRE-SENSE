# AttireSense

> **Look Better, Effortlessly** — AI-powered personal fashion assistant

AttireSense is a browser-based AI stylist that gives you personalized outfit recommendations based on your body type, skin tone, occasion, climate, and style preferences — powered by Google Gemini.

## ✨ Features

- **9-Step Style Profile** — Gender, skin tone, height, body shape, age, climate, environment, occasion, style preference
- **AI Outfit Recommendations** — Full outfits (top, bottom, shoes, accessories) with "why this works" explanations
- **Color Matching** — Colors curated for your exact skin tone
- **Multi-turn Chat** — Context-aware follow-up questions
- **100% Client-side** — No server, no sign-up, your data stays in your browser

## 📸 Screenshots

![AttireSense App Screenshot](screenshots/Screenshot%202026-04-01%20002513.png)

## 🚀 Live Demo

> [**Open AttireSense →**](https://oindrilaverse.github.io/THE-ATTIRE-SENSE/)

## 🛠️ How to Use

1. Open `index.html` (or visit the GitHub Pages link above)
2. Click **"Build My Style Profile →"** and answer 9 quick questions
3. On the chat page, click **🔑 API Key** and paste your free [Gemini API key](https://aistudio.google.com/app/apikey)
4. Ask *"What should I wear today?"* and get your perfect outfit!

## 📁 Project Structure

```
AttireSense/
├── index.html          # Landing page
├── onboarding.html     # 9-step profile builder
├── chat.html           # AI chat interface
├── ATTIRE.html         # Standalone all-in-one version
├── css/
│   └── styles.css      # Brand design system
└── js/
    ├── app.js          # Shared utilities & Gemini prompt builder
    ├── onboarding.js   # Onboarding step logic
    └── chat.js         # Gemini 2.0 Flash API integration
```

## 🎨 Brand Colors

| Color | Hex | Use |
|-------|-----|-----|
| Deep Dark | `#0E141C` | Background |
| Brand Purple | `#341B6E` | Primary accent |
| Muted Blue | `#607EA2` | Secondary |
| Steel Blue | `#8791AC` | Text muted |
| Warm Neutral | `#BDB3A3` | Accent |

## 🔑 API Key

Get your free Gemini API key at [Google AI Studio](https://aistudio.google.com/app/apikey).  
Your key is stored **only in your browser's localStorage** — never sent anywhere except directly to Google's API.

## 📄 License

MIT License — free to use and modify.
