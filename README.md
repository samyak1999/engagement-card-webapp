# Atelier Vow — 3D Royal Engagement Invitation

An interactive 3D wedding engagement invitation built with **Three.js**, **React 19**, **Tailwind CSS**, **Motion**, and an **Express** backend powered by the **Gemini API**. Users can open a bespoke velvet envelope sealed with an embossed wax monogram to watch the invitation card glide out and pop up with an unfolding 3D gold ring crest, drifting metallic petals, and live Admin customization.

---

## Features

- **Interactive 3D Pop-Up Envelope & Card**
  - Multi-part procedural 3D velvet envelope with pocket cavity, art-deco gold foil inner liner, hinged beveled flap, and 4-part embossed wax seal.
  - Smooth, frame-rate-independent reveal choreography: click the wax seal, press `Space`, or scrub the **Reveal** slider to inspect every stage from sealed envelope to upright pop-up card.
  - Unfolding 3D brushed-gold architectural crest featuring interlocking engagement rings, a faceted solitaire diamond, sculpted laurel sprigs, and instanced floating gold-leaf petals.
  - Studio PBR lighting (`RoomEnvironment` IBL, 3-point key/fill/rim rig, `ACESFilmicToneMapping`, and veined marble plinth with brushed-gold inlay ring).

- **Royal Silk Artwork & Live Compositing**
  - Uses the royal violet-silk engagement card artwork (`/public/assets/aistudio/1_b874f7ba.png`) with metallic foil maps that catch 3D studio highlights.
  - Smart canvas compositing updates only modified fields (couple names, header, date, time, venue, typography, and ink color) directly over the silk-and-floral artwork while preserving the rings and floral borders.
  - Supports uploading custom client card artwork (`PNG`, `JPG`, `WebP`) or switching to procedural **Bespoke Letterpress** stationery.

- **Admin Studio (Customize for Any Client Request)**
  - **Natural-Language Client Request Customizer**: Paste or type any freeform client request (e.g., couple names, ceremony type, date, time, venue, theme, or typography) and apply structured updates live via `POST /api/customize-card`.
  - **Direct Field Editor**: Fine-tune every card detail, monogram, calligraphy style, and ink color in real time.
  - **5 Curated 3D Stationery Suites**: Switch between *Royal Amethyst*, *Emerald Sovereign*, *Midnight Sapphire*, *Crimson Velvet*, and *Ivory Atelier*.
  - **Client Profile Library**: Save, switch between, and share multiple client invitations locally via `localStorage`.

- **Downloads & Reuse**
  - **Download Printable Card (PNG)**: High-resolution (`1860 × 2622`) invitation ready to print or share.
  - **Download 3D Studio Snapshot (PNG)**: Captures the current live 3D camera angle.
  - **Copy Guest Share Link**: Encodes the customized invitation in the URL hash (`#invite=...`) for instant sharing.
  - **JSON Template Export / Import**: Save and reload invitation configurations across events.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Motion (`motion/react`), Lucide Icons
- **3D Engine**: Three.js (`WebGLRenderer`, `OrbitControls`, `RoomEnvironment`, `RectAreaLight`, `InstancedMesh`, procedural `CanvasTexture` PBR maps)
- **Backend**: Express, `tsx`, `@google/genai` (`gemini-4-hydrogen` with structured JSON schema)

---

## Project Structure

```text
.
├── index.html                          # Entry HTML & Google Fonts (Cormorant Garamond, Great Vibes, Plus Jakarta Sans)
├── server.ts                           # Express + Vite server & POST /api/customize-card endpoint
├── public/
│   └── assets/aistudio/1_b874f7ba.png  # Default royal violet-silk engagement invitation artwork
├── src/
│   ├── main.tsx                        # React entry point
│   ├── App.tsx                         # Top-level app orchestration, downloads, persistence, shortcuts
│   ├── index.css                       # Global styles & Tailwind v4 tokens
│   ├── types/
│   │   └── invitation.ts               # InvitationData, StationeryTheme presets, storage & URL helpers
│   ├── three/
│   │   ├── textures.ts                 # Procedural marble/paper/wax/foil textures & live artwork compositor
│   │   ├── geometry.ts                 # Composite 3D builders for envelope, card, pop-up crest & atelier stage
│   │   └── InvitationSceneManager.ts   # Three.js scene lifecycle, PBR lighting, kinematics & raycasting
│   └── components/
│       ├── InvitationCanvas.tsx        # Isolated WebGL canvas mount with context-loss fallback
│       ├── ControlDock.tsx             # Collapsible bottom control dock, camera presets & download menu
│       └── AdminStudioPanel.tsx        # AI client-request form, field editor, artwork upload & client library
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- A valid `GEMINI_API_KEY` environment variable for the Admin Studio's natural-language request customizer.

### Installation & Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables (copy `.env.example` to `.env`):
   ```bash
   GEMINI_API_KEY="your_gemini_api_key"
   ```

3. Start the full-stack development server on port `3000`:
   ```bash
   npm run dev
   ```

### Build & Lint

```bash
npm run lint    # Type-check with TypeScript
npm run build   # Build client bundle into dist/
npm start       # Run server in production mode
```

---

## API Reference

### `POST /api/customize-card`

Parses a natural-language admin customization request against the current invitation configuration and returns structured updates.

**Request Body:**
```json
{
  "requestText": "Change names to Ananya & Vikram, Ring Ceremony on Sunday 24th January 2027 at 6:30 PM, Taj Lake Palace, Udaipur, Emerald Sovereign theme.",
  "currentData": { "...": "..." }
}
```

**Response:**
```json
{
  "updates": {
    "partnerOne": "Ananya",
    "partnerTwo": "Vikram",
    "monogram": "A & V",
    "themeId": "emerald"
  },
  "summary": "Updated the invitation for Ananya & Vikram's Ring Ceremony at Taj Lake Palace, Udaipur with the Emerald Sovereign theme."
}
```

---

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Open or close the 3D invitation card |
| `H` | Collapse or expand the bottom control dock (Zen mode) |
| `Ctrl / Cmd + Enter` | Submit the Admin Studio client request textarea |
