# PROJECT_MANIFEST.md — `english-learning-newbie` (Cô Giáo Nhỏ / Kokoro English Studio)

## File Tree & Module Responsibilities
- `src/App.tsx`: 16:9 zero-scrollbar 2027 Ecosystem Game-HUD shell (`40fr/60fr` split, 5 lesson modes, carousel navigation, Bento AI coach, Hover Guide Zone, `[F10]` portfolio exit listener).
- `src/components/KokoroStage.tsx`: Kokoro stick-figure SVG renderer (`drawHero` with full female hair crown & side-locks, `preserveAspectRatio="xMidYMid meet"`), `renderMoodOverlay`, 5 context-aware scenes (`daily`, `phonics`, `vocab`, `grammar`, `quiz`), and balanced 2-line karaoke subtitle engine (`speakBalancedText`).
- `src/utils/geminiClient.ts`: Client-side BYOK Gemini SDK caller (`localStorage` key), local `/api/chat` fallback, and offline coach fallback.
- `src/utils/audio.ts`: Cross-platform Web Speech synthesis & mobile speech recognition + pronunciation similarity scorer.
- `src/data/curriculum.ts`: 50-day beginner English curriculum (`CURRICULUM_LESSONS`, `PHASES`) and pocket clinical flashcards (`POCKET_HANDBOOK_CARDS`).
- `src/components/RoleplayModal.tsx`, `VoiceChatModal.tsx`, `CelebrationModal.tsx`: Interactive clinic roleplay, voice call, and completion celebration modals.
- `src/index.css`: Tailwind v4 theme, full-viewport zero-scrollbar rules, and `.no-scrollbar` utility for internal chat logs.

## Asset vs. Procedural Rendering Matrix
| Entity | Pipeline | Status |
| :--- | :--- | :--- |
| Kokoro Tutor Character | Procedural SVG (`drawHero` in `KokoroStage.tsx`) | Active (`preserveAspectRatio="xMidYMid meet"`) |
| Scene Backdrops (`phonics`, `vocab`, `daily`, `grammar`, `quiz`) | Procedural SVG (`renderSceneBackdrop`) | Active |
| Mood Overlays (`idle`, `speaking`, `loading`, `correct`, `wrong`) | Procedural SVG (`renderMoodOverlay`) | Active |

## Open Bugs & Softlock Tracker
- None open.

## Build History
- `2026-12-07`: Upgraded to 2027 Ecosystem Game-HUD standard with `KokoroStage.tsx`, 40/60 zero-scrollbar Bento+Carousel layout, `speakBalancedText` karaoke subtitles, BYOK Gemini key modal, and Below-Menu On-Hover Guide Zone.
