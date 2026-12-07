# DEVLOG_POSTMORTEM.md — `english-learning-newbie`

* **[ERR-01] Vertical Scrollbar & Multi-View Bloat in Embedded 16:9 Portfolio Iframes**
  * **Visual Symptom / What Broke:** The original layout used `min-h-screen` with stacked cards, long chat panels, and multi-column grids that overflowed `<= 620px`-tall portfolio iframes.
  * **Why It Happened:** Traditional scrolling web layouts do not fit inside fixed 16:9 game HUD viewports.
  * **Human Architectural Fix:** Redesigned `src/App.tsx` to `h-screen w-screen overflow-hidden flex flex-col` with a `40fr / 60fr` split, a `KokoroStage` live SVG presenter on the left, and a single-item Bento + Carousel (`< Prev | 1 / N | Next >`) + compact AI Coach on the right, plus a dedicated `>= 14px` Below-Menu On-Hover Guide Zone.
  * **Devlog Video Hook / B-Roll Note:** Show side-by-side comparison of the old scrolling page vs. the crisp zero-scrollbar 16:9 Kokoro Game-HUD with live karaoke word highlighting.
