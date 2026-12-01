# CricketVerse 3D

An interactive, fully procedural 3D cricket stadium demo ticket booking system for the browser. Explore the ground, tap a stand to fly in close, pick seats, preview the match from any seat and book demo tickets. All prices, availability and bookings are simulated (no payment, no server; bookings are kept in your browser).

Built with Three.js, GSAP and Vite by [Shuvajit-Ghosh](https://github.com/Shuvajit-Ghosh) with Claude(sonnet 5.5). Original implementation, no code or assets from other projects.

## Run locally
```bash
npm install
npm run dev
```
Open the address Vite prints (usually http://localhost:5173). Requires Node 18+.

## Features
- Stadium with a modern curved-glass pavilion built into the stand, a full roof with LED floodlight panels and LED scoreboards, set against a hill-and-mountain backdrop
- ~7,000 instanced seats in four categories, tap-to-zoom stands, seat hover preview, first-person seat view with seat-to-seat switching
- Demo ticket booking: add up to 6 seats, confirm, view a 3D tilting ticket, download it as PNG, see it under "My tickets"
- Day, Sunset and Night lighting; animated match, crowd and synthesized crowd sound (toggle)
- Low / Medium / High graphics with adaptive resolution

## Controls
Drag: rotate · Scroll / pinch: zoom · Tap a stand: fly in · Tap a seat: select · Esc: close windows / leave seat view

## Support
If you love this project you can support this from the support window.

## Project layout
`src/stadium` · `src/camera` · `src/animation` · `src/audio` · `src/components` (UI and booking) · `src/data/stadiumConfig.js`

## License
MIT, see `LICENSE`.
