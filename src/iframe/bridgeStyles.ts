export const BRIDGE_CSS = `
html[data-vhe-mode="edit"] body :is(p,h1,h2,h3,h4,h5,h6,li,td,th,blockquote,figcaption,caption,dd,dt,pre,address) {
  cursor: text;
  transition: outline-color 0.14s ease, background-color 0.14s ease;
}
html[data-vhe-mode="edit"] body :is(p,h1,h2,h3,h4,h5,h6,li,td,th,blockquote,figcaption,caption,dd,dt,pre,address):hover {
  outline: 1.5px dashed rgba(37, 99, 235, 0.4);
  outline-offset: 4px;
  border-radius: 3px;
}
html[data-vhe-mode="edit"] a {
  cursor: text;
}
body img {
  max-width: 100%;
  height: auto;
  image-rendering: auto;
  -ms-interpolation-mode: bicubic;
}
html[data-vhe-mode="edit"] img,
html[data-vhe-mode="edit"] audio,
html[data-vhe-mode="edit"] video {
  cursor: pointer;
}
html[data-vhe-mode="edit"] img:hover,
html[data-vhe-mode="edit"] audio:hover {
  outline: 2px solid rgba(37, 99, 235, 0.5);
  outline-offset: 2px;
}
.vhe-editing {
  outline: 2px solid #2563eb !important;
  outline-offset: 4px !important;
  background-color: rgba(37, 99, 235, 0.045) !important;
  border-radius: 4px;
}
html[data-vhe-mode="edit"] body :is(p,h1,h2,h3,h4,h5,h6,li,blockquote):empty {
  min-height: 1.4em;
}
html[data-vhe-mode="edit"] body :is(p,h1,h2,h3,h4,h5,h6,li,blockquote).vhe-editing:empty::before {
  content: "Type here…";
  color: rgba(100, 116, 139, 0.55);
  pointer-events: none;
}
.vhe-selected {
  outline: 2.5px solid #2563eb !important;
  outline-offset: 3px !important;
}
[data-vhe-math-raw="true"],
mjx-container,
.MathJax,
.MathJax_Display {
  cursor: default !important;
}
html[data-vhe-mode="edit"] [data-vhe-math-raw="true"] {
  background: rgba(99, 102, 241, 0.09);
  border-radius: 3px;
  padding: 0 2px;
  user-select: all;
}
.fx-math-node {
  border-radius: 6px;
  transition: outline-color 0.14s ease, background-color 0.14s ease;
}
.fx-math-node[data-math-mode="display"] {
  display: block;
  text-align: center;
  margin: 14px 0;
}
.fx-math-node[data-math-mode="inline"] {
  display: inline-block;
  vertical-align: middle;
}
html[data-vhe-mode="edit"] .fx-math-node {
  cursor: pointer !important;
}
html[data-vhe-mode="edit"] .fx-math-node:hover {
  outline: 1.5px dashed rgba(0, 102, 255, 0.55);
  outline-offset: 3px;
  background: rgba(0, 102, 255, 0.05);
}
mjx-container[jax="SVG"] {
  direction: ltr;
  display: inline-block;
}
mjx-container[jax="SVG"][display="true"] {
  display: block;
  text-align: center;
  margin: 0.4em 0;
}
mjx-container[jax="SVG"] > svg {
  overflow: visible;
}

/* WordPress-style interactive inline + button at the end of paragraphs, headings, lists, blockquotes */
.vhe-inline-add {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 22px !important;
  height: 22px !important;
  min-width: 22px !important;
  min-height: 22px !important;
  margin-left: 8px !important;
  padding: 0 !important;
  border: 1.5px solid rgba(37, 99, 235, 0.45) !important;
  border-radius: 999px !important;
  background: #eff6ff !important;
  color: #2563eb !important;
  font-family: system-ui, -apple-system, sans-serif !important;
  font-size: 15px !important;
  font-weight: 700 !important;
  line-height: 1 !important;
  vertical-align: middle !important;
  cursor: pointer !important;
  opacity: 0.45 !important;
  user-select: none !important;
  -webkit-user-select: none !important;
  transition: opacity 0.16s ease, transform 0.16s ease, background-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease !important;
}
:is(p,h1,h2,h3,h4,h5,h6,blockquote,li,td,th,caption,dd,dt,figcaption,pre):hover > .vhe-inline-add,
.vhe-inline-add:hover,
.vhe-inline-add:focus-visible,
.vhe-inline-add[data-vhe-active="true"] {
  opacity: 1 !important;
  background: #2563eb !important;
  border-color: #2563eb !important;
  color: #ffffff !important;
  transform: scale(1.14) !important;
  box-shadow: 0 3px 10px rgba(37, 99, 235, 0.35) !important;
  outline: none !important;
}
@media (pointer: coarse) {
  .vhe-inline-add {
    width: 28px !important;
    height: 28px !important;
    min-width: 28px !important;
    min-height: 28px !important;
    font-size: 18px !important;
    opacity: 0.78 !important;
  }
  #vhe-resize-box .vhe-handle {
    width: 20px;
    height: 20px;
  }
  #vhe-resize-box .vhe-handle[data-corner="se"] {
    right: -10px;
    bottom: -10px;
  }
  #vhe-resize-box .vhe-handle[data-corner="sw"] {
    left: -10px;
    bottom: -10px;
  }
}

#vhe-block-delete-btn {
  position: fixed;
  z-index: 2147483641;
  display: none;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 1.5px solid rgba(225, 29, 72, 0.45);
  border-radius: 999px;
  background: #fff1f2;
  color: #e11d48;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.14);
  user-select: none;
  -webkit-user-select: none;
  transition: transform 0.14s ease, background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}
#vhe-block-delete-btn:hover,
#vhe-block-delete-btn:focus-visible {
  background: #e11d48;
  border-color: #e11d48;
  color: #ffffff;
  transform: scale(1.12);
  outline: none;
}
@media (pointer: coarse) {
  #vhe-block-delete-btn {
    width: 28px;
    height: 28px;
    font-size: 17px;
  }
}

#vhe-resize-box {
  position: fixed;
  pointer-events: none;
  border: 2px solid #2563eb;
  z-index: 2147483640;
  box-sizing: border-box;
  display: none;
}
#vhe-resize-box .vhe-handle {
  position: absolute;
  width: 14px;
  height: 14px;
  background: #ffffff;
  border: 2px solid #2563eb;
  border-radius: 999px;
  pointer-events: auto;
  touch-action: none;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.35);
}
#vhe-resize-box .vhe-handle[data-corner="se"] {
  right: -7px;
  bottom: -7px;
  cursor: nwse-resize;
}
#vhe-resize-box .vhe-handle[data-corner="sw"] {
  left: -7px;
  bottom: -7px;
  cursor: nesw-resize;
}
#vhe-resize-box .vhe-handle[data-corner="ne"] {
  right: -7px;
  top: -7px;
  cursor: nesw-resize;
}
#vhe-resize-box .vhe-handle[data-corner="nw"] {
  left: -7px;
  top: -7px;
  cursor: nwse-resize;
}
`;
