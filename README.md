# Visual HTML Notes Editor

A modern, responsive React + TypeScript web application for visually editing existing educational HTML notes without modifying or breaking their original HTML structure, CSS styling, or MathJax equations.

## Features

- **Fidelity-First Hybrid Architecture:** Renders imported `.html` / `.htm` files inside a sandboxed `<iframe>` (`sandbox="allow-scripts"`) communicating over a private, token-verified `MessageChannel`.
- **Direct Visual Text Editing:** Click paragraphs, headings, lists, blockquotes, or table cells to edit inline with nested formatting (`<b>`, `<i>`, `<u>`, `<sub>`, `<sup>`, `<a>`) preserved.
- **MathJax & LaTeX Protection:** Protects rendered `<mjx-container>` nodes and raw `$...$`, `$$...$$`, `\(...\)`, and `\[...\]` delimiters as non-editable atomic units.
- **WordPress-Style Block Controls:** Hover (or tap on mobile) any block to reveal `+` insertion controls for adding images or audio right after valid structural containers.
- **Interactive Media Management:** Resize images via corner drag handles (mouse & touch) or preset percentages, align left/center/right, add/edit/remove captions, replace files, and delete with confirmation.
- **Mobile-Safe Media Pipeline:** Uses `File.arrayBuffer()` with `FileReader` fallback and magic-byte MIME sniffing for reliable uploads from Android/iOS local and cloud pickers.
- **Memory-Efficient Undo/Redo:** Zustand-backed grouped history stack (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Y` / `Ctrl/Cmd+Shift+Z`) that deduplicates large Base64 assets.
- **Standalone HTML Export:** Strips all editor-only attributes/overlays, restores original scripts, preserves MathJax and embedded Base64 media, and includes an optional offline SVG MathJax bundler.
- **Fully Responsive:** Tailored layouts for desktop, tablet, and mobile (sticky bottom action bar + Vaul bottom sheet drawer).

## Setup & Installation

```bash
npm install
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

### Running Tests

```bash
npm test
```

## Testing Checklist

1. Click **Try Sample MathJax Notes** on the empty screen or drag-and-drop your own `.html` file.
2. Click inside a paragraph or heading to edit text and highlight words to apply Bold/Italic/Link formatting.
3. Verify LaTeX / MathJax formulas remain locked and uncorrupted while editing surrounding text.
4. Hover/tap a block's `+` button to insert an image or audio file; resize and align the image using the floating toolbar or corner drag handles.
5. Test Undo (`Ctrl+Z`) and Redo (`Ctrl+Y`), switch between **Edit** and **Preview** modes, and export via **Export**.
6. Open the exported `-edited.html` directly in any browser to verify standalone rendering.
