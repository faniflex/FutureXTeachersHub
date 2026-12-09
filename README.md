# FutureX Teachers Hub

A client-side React + TypeScript Progressive Web App (PWA) for educators to visually edit HTML lesson notes, build MathJax equations, and embed media inside a sandboxed `<iframe>` without breaking original CSS, layout, or scripts.

![Version](https://img.shields.io/badge/version-1.0.0-0066FF)
![React](https://img.shields.io/badge/React-18.3-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6)
![Vite](https://img.shields.io/badge/Vite-5.4-646CFF)
![Tests](https://img.shields.io/badge/Vitest-31_passing-22C55E)

---

## Overview & Architecture

Traditional rich-text editors strip custom stylesheets, break responsive wrappers, or corrupt LaTeX/MathJax formulas when importing existing HTML teaching materials. **FutureX Teachers Hub** solves this by keeping the imported document intact inside a sandboxed `<iframe>` (`sandbox="allow-scripts"`) while driving all editing, formatting, media resizing, and MathJax insertion from a React + Zustand workspace over a token-authenticated `MessageChannel`.

```mermaid
flowchart LR
  subgraph Parent["React + Zustand Workspace (src/)"]
    UI["TopNavbar / EditorToolbar / FloatingBlockControls"]
    Store["editorStore & historyStore"]
    Math["EquationBuilderTab (mathjax-full)"]
    Media["MediaUploader (arrayBuffer / FileReader)"]
    Export["htmlExporter (Standalone HTML + Offline MathJax)"]
  end

  subgraph Bridge["MessageChannel (Token-Verified)"]
    Msg["iframeMessaging.ts <-> types/messages.ts"]
  end

  subgraph Frame["Sandboxed Iframe (srcdocBuilder.ts)"]
    DOM["Original Lesson HTML + CSS + Scripts"]
    Script["bridgeScript.ts + bridgeStyles.ts"]
  end

  UI --> Store
  Math --> Store
  Media --> Msg
  Store --> Msg
  Msg <--> Script
  Script <--> DOM
  Script --> Export
```

### Core Capabilities

- **Inline Block & Media Authoring:** Hover or tap blocks (`p`, `h1`–`h6`, `blockquote`, `li`, `td`, `th`, `caption`, `dd`, `dt`, `figcaption`, `pre`) to open `+` insertion controls for **Paragraph**, **Heading (`<h2>`)**, **Bullet list**, **Quote (`<blockquote>`)**, **Image**, and **Audio**, or use the top toolbar.
- **Anchor-Accurate DOM Insertion:** Inserts directly after the target block, inside `<li>` items (with new bullets inserted immediately after the clicked `<li>`), and after enclosing `<table>` elements for table cells.
- **Visual Math Equation Builder:** Build equations with categorized symbol templates, edit LaTeX directly, validate syntax via `mathjax-full`, preview live SVG output, and insert at cursor, above/below block, or replace existing math nodes.
- **MathJax & LaTeX Protection:** Keeps `<mjx-container>` and raw `$...$`, `$$...$$`, `\(...\)`, and `\[...\]` expressions locked as non-editable atomic units during inline text editing.
- **Mobile-Safe Media Pipeline:** Reads images and audio via `File.arrayBuffer()` with `FileReader` fallback and magic-byte MIME detection, embedding Base64 assets with corner-drag resizing, alignment, and captions.
- **Standalone Export & PWA:** Exports clean HTML with editor overlays stripped and optional offline `/mathjax/tex-svg.js` embedding; ships with `public/manifest.json` and `public/sw.js` for installable offline use.

---

## Quick Start

### Prerequisites

- **Node.js** `>= 18` (LTS recommended)
- **npm** `>= 9`

### Install & Run Locally

```bash
git clone <repository-url>
cd FutureXTeachersHub
npm install
npm run dev
```

Vite starts the local dev server at `http://localhost:5173` (or the next available port if `5173` is in use).

---

## Configuration

This application runs 100% client-side in the browser and **does not require any `.env` file or environment variables** (`import.meta.env` / `process.env` are not used).

| Setting | Location | Purpose | Default |
| --- | --- | --- | --- |
| `PACKAGE_VERSION` | [vite.config.ts](vite.config.ts) | Build-time define required by `mathjax-full` | `"3.2.1"` |
| Path Alias `@` | [vite.config.ts](vite.config.ts) | Maps `@/*` imports to `./src/*` | `./src` |
| Static Output | [vercel.json](vercel.json) | Deployment output directory | `dist` |
| PWA Manifest | [public/manifest.json](public/manifest.json) | Standalone/window-controls-overlay install metadata | Configured |

---

## Usage & Examples

1. **Open a Lesson:** Drag and drop any `.html` / `.htm` file onto the canvas, click **Open HTML**, or load the built-in sample (`public/sample-notes.html`). Recent lessons are persisted in browser storage (`src/services/recentBrowserStorage.ts`).
2. **Edit Text Inline:** Click any paragraph, heading, list item, quote, or table cell to edit text; select words to apply **Bold**, **Italic**, **Underline**, **Subscript**, **Superscript**, or **Link**.
3. **Insert Blocks or Media:**
   - Click the inline `+` button on any block to insert **Paragraph**, **Heading**, **Bullet list**, **Quote**, **Add image**, or **Add audio** at that anchor.
   - Or select a block and use the **Heading**, **Text**, **List**, **Image**, or **Audio** buttons in the top toolbar.
4. **Build Math Equations:** Open **Equation Builder** from the toolbar, insert templates (fractions, roots, matrices, calculus, Greek letters), verify live validation, and choose where to insert (`cursor`, `above`, `below`, or `replace`).
5. **Undo/Redo & Export:** Use `Ctrl/Cmd+Z` and `Ctrl/Cmd+Y` (or `Ctrl/Cmd+Shift+Z`), toggle **HTML Editor** / **Live Preview**, and click **Export** to download a standalone `-edited.html` file.

---

## Project Structure

```text
FutureXTeachersHub/
├── index.html                  # App shell, PWA meta tags, theme-color
├── vite.config.ts              # Vite + Vitest (jsdom) + mathjax-full config
├── vercel.json                 # Static build output directory (dist)
├── public/
│   ├── manifest.json           # PWA manifest
│   ├── sw.js                   # Service worker for offline caching
│   ├── sample-notes.html       # Built-in sample MathJax lesson
│   └── mathjax/tex-svg.js      # Offline SVG MathJax runtime
└── src/
    ├── App.tsx                 # Root workspace & providers
    ├── main.tsx                # Entry point & service worker registration
    ├── components/
    │   ├── editor/             # EditorToolbar, IframeWrapper, FloatingBlockControls, AddBlockMenuItems
    │   ├── math/               # EquationBuilderTab, MathPreview, MathValidator, InsertEquationDialog
    │   ├── media/              # MediaUploader, ImageToolbar, AudioToolbar, ImageCaptionEditor
    │   ├── dialogs/            # ExportDialog, ImportDialog, ConfirmDialog
    │   └── layout/             # TopNavbar, AppFooter, MobileBottomBar
    ├── iframe/
    │   ├── bridgeScript.ts     # Injected iframe editing, selection, + anchor, and DOM insertion engine
    │   ├── bridgeStyles.ts     # Editor-only hover/focus/+ button styles (stripped on export)
    │   └── mathProtector.ts    # MathJax / LaTeX protection helpers
    ├── services/
    │   ├── domInsertion.ts     # Safe structural insertion point resolver
    │   ├── htmlParser.ts       # HTML parser & MathJax/script handling
    │   ├── htmlExporter.ts     # Clean HTML export & offline MathJax bundling
    │   ├── iframeMessaging.ts  # Token-verified MessageChannel bridge
    │   └── mathJaxRenderer.ts  # Client-side SVG MathJax renderer & validator
    ├── store/
    │   ├── editorStore.ts      # Active document, selection, anchor, and mode state
    │   └── historyStore.ts     # Undo/redo snapshot stack
    └── __tests__/              # Vitest + Testing Library unit & integration suites
```

---

## Development & Contributing

All scripts are defined in [package.json](package.json):

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npx tsc --noEmit` | Run TypeScript typechecking |
| `npm test` | Run all Vitest suites once (`vitest run`) |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run lint` | Run ESLint across the repository (`eslint .`) |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |

### Contributing

1. Run `npx tsc --noEmit`, `npm test`, and `npm run lint` before opening a pull request.
2. Add or update Vitest coverage in `src/__tests__/` for any DOM insertion, MathJax, or bridge message changes.

### License

[TODO: Clarify license — no `LICENSE` file or `"license"` field in `package.json` is currently present.]
