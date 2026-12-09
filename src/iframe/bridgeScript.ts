export function buildBridgeScript(sessionToken: string, initialMode: 'edit' | 'preview'): string {
  const safeToken = JSON.stringify(sessionToken);
  const safeMode = JSON.stringify(initialMode);

  return `(function () {
  "use strict";
  var TOKEN = ${safeToken};
  var mode = ${safeMode};
  var port = null;
  var pendingMessages = [];

  var EDITABLE_SELECTOR = 'p,h1,h2,h3,h4,h5,h6,li,td,th,blockquote,figcaption,caption,dd,dt,pre,address';
  var FORBIDDEN_TAGS = new Set([
    'SCRIPT','STYLE','BUTTON','INPUT','SELECT','TEXTAREA','OPTION',
    'IFRAME','OBJECT','EMBED','VIDEO','SVG','CANVAS','NOSCRIPT','TEMPLATE'
  ]);
  var INLINE_TAGS = new Set([
    'SPAN','A','B','I','EM','STRONG','U','S','SMALL','MARK','SUB','SUP',
    'CODE','KBD','SAMP','VAR','ABBR','CITE','Q','TIME','LABEL','FONT',
    'BIG','TT','INS','DEL','BDI','BDO','IMG','BR','WBR','MJX-CONTAINER'
  ]);
  var INVALID_MEDIA_PARENTS = new Set([
    'P','H1','H2','H3','H4','H5','H6','UL','OL','MENU','DL',
    'TABLE','THEAD','TBODY','TFOOT','TR','COLGROUP','SELECT','OPTGROUP',
    'TEXTAREA','PRE','SCRIPT','STYLE'
  ]);
  var SKIP_MATH_TAGS = new Set([
    'SCRIPT','STYLE','CODE','PRE','TEXTAREA','MJX-CONTAINER','MJX-ASSISTIVE-MML','MATH'
  ]);
  var LATEX_RE = /(\\$\\$[\\s\\S]+?\\$\\$|\\\\\\[[\\s\\S]+?\\\\\\]|\\\\\\([\\s\\S]+?\\\\\\)|(?<!\\\\)\\$(?!\\s)([^\\n$]*?[^\\s\\\\$]|[^\\s\\\\$])\\$(?!\\d))/g;

  var ADD_BUTTON_BLOCKS = 'p,h1,h2,h3,h4,h5,h6,blockquote,li,td,th,caption,dd,dt,figcaption,pre';
  var DELETABLE_SELECTOR = 'p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,dd,dt,figcaption,figure,table,img,audio,.fx-math-node';
  var blockSeq = 1;
  var mediaSeq = 1;
  var mathSeq = 1;
  var editingEl = null;
  var lastActiveBlockEl = null;
  var lastSavedRange = null;
  var editStartHtml = '';
  var selectedMediaEl = null;
  var selectedMathEl = null;
  var hoveredBlockEl = null;
  var insertAnchor = null;
  var activeAddButtonEl = null;
  var typingCommitTimer = null;
  var rafId = null;
  var resizeBox = null;
  var blockDeleteBtn = null;
  var deleteTargetEl = null;
  var activeDrag = null;

  function post(msg) {
    msg.token = TOKEN;
    if (port) {
      port.postMessage(msg);
    } else {
      pendingMessages.push(msg);
    }
  }

  function toRect(el) {
    if (!el || !el.isConnected) return null;
    var r = el.getBoundingClientRect();
    return {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
      right: r.right,
      bottom: r.bottom
    };
  }

  function ensureBlockId(el) {
    if (!el) return '';
    var id = el.getAttribute('data-vhe-block-id');
    if (!id) {
      id = 'vhe_b_' + (blockSeq++);
      el.setAttribute('data-vhe-block-id', id);
    }
    return id;
  }

  function ensureMediaId(el) {
    if (!el) return '';
    var id = el.getAttribute('data-vhe-media-id');
    if (!id) {
      id = 'vhe_m_' + (mediaSeq++);
      el.setAttribute('data-vhe-media-id', id);
    }
    return id;
  }

  function ensureMathId(el) {
    if (!el) return '';
    var id = el.getAttribute('data-vhe-math-id');
    if (!id) {
      id = 'vhe_math_' + (mathSeq++);
      el.setAttribute('data-vhe-math-id', id);
    }
    return id;
  }

  function saveEditingRange() {
    if (!editingEl || !editingEl.isConnected) return;
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    var range = sel.getRangeAt(0);
    if (editingEl.contains(range.commonAncestorContainer)) {
      try {
        lastSavedRange = range.cloneRange();
      } catch (e) {}
    }
  }

  function isInMath(node) {
    var n = node, guard = 0;
    while (n && guard++ < 200) {
      if (n.nodeType === 1) {
        var tag = n.tagName;
        if (
          tag === 'MJX-CONTAINER' ||
          tag === 'MJX-ASSISTIVE-MML' ||
          tag === 'MATH' ||
          n.hasAttribute('data-vhe-math-raw') ||
          n.hasAttribute('data-math-type') ||
          (n.classList && n.classList.contains('fx-math-node'))
        ) {
          return true;
        }
        if (n.classList && (
          n.classList.contains('MathJax') ||
          n.classList.contains('MathJax_Preview') ||
          n.classList.contains('MathJax_Display') ||
          n.classList.contains('MathJax_SVG')
        )) return true;
      }
      n = n.parentNode;
    }
    return false;
  }

  function protectRawMath(root) {
    if (!root) return;
    root.querySelectorAll('mjx-container, .fx-math-node, .MathJax, .MathJax_Display, .MathJax_SVG').forEach(function (m) {
      m.setAttribute('contenteditable', 'false');
    });
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var p = node.parentElement;
        while (p && p !== root.parentElement) {
          if (
            SKIP_MATH_TAGS.has(p.tagName) ||
            p.hasAttribute('data-vhe-math-raw') ||
            p.hasAttribute('data-math-type') ||
            (p.classList && p.classList.contains('fx-math-node'))
          ) {
            return NodeFilter.FILTER_REJECT;
          }
          p = p.parentElement;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var textNodes = [];
    var cur = walker.nextNode();
    while (cur) { textNodes.push(cur); cur = walker.nextNode(); }
    textNodes.forEach(function (tn) {
      var val = tn.nodeValue || '';
      LATEX_RE.lastIndex = 0;
      if (!LATEX_RE.test(val)) return;
      LATEX_RE.lastIndex = 0;
      var frag = document.createDocumentFragment();
      var last = 0, m;
      while ((m = LATEX_RE.exec(val)) !== null) {
        if (m.index > last) frag.appendChild(document.createTextNode(val.slice(last, m.index)));
        var sp = document.createElement('span');
        sp.setAttribute('data-vhe-math-raw', 'true');
        sp.setAttribute('contenteditable', 'false');
        sp.setAttribute('tabindex', '-1');
        sp.textContent = m[0];
        frag.appendChild(sp);
        last = m.index + m[0].length;
      }
      if (last < val.length) frag.appendChild(document.createTextNode(val.slice(last)));
      if (tn.parentNode) tn.parentNode.replaceChild(frag, tn);
    });
  }

  function unprotectRawMath(root) {
    if (!root) return;
    root.querySelectorAll('span[data-vhe-math-raw]').forEach(function (sp) {
      var tn = document.createTextNode(sp.textContent || '');
      if (sp.parentNode) sp.parentNode.replaceChild(tn, sp);
    });
    root.querySelectorAll('mjx-container[contenteditable], .MathJax[contenteditable]').forEach(function (m) {
      m.removeAttribute('contenteditable');
    });
    root.normalize();
  }

  function refreshMathJax(target) {
    try {
      var MJ = window.MathJax;
      if (!MJ) return;
      if (typeof MJ.typesetPromise === 'function') {
        var targets = target ? [target] : undefined;
        MJ.typesetPromise(targets).catch(function () {});
      } else if (MJ.Hub && typeof MJ.Hub.Queue === 'function') {
        MJ.Hub.Queue(['Typeset', MJ.Hub, target || document.body]);
      }
    } catch (e) {}
  }

  function removeInlineAddButtons() {
    document.querySelectorAll('.vhe-inline-add').forEach(function (btn) {
      btn.remove();
    });
    activeAddButtonEl = null;
  }

  function injectInlineAddButtons() {
    removeInlineAddButtons();
    if (mode !== 'edit' || !document.body) return;
    var blocks = document.body.querySelectorAll(ADD_BUTTON_BLOCKS);
    blocks.forEach(function (block) {
      if (block === editingEl) return;
      if (isInMath(block)) return;
      if (block.closest && block.closest('[data-vhe-internal]')) return;
      if (block.tagName === 'LI' && block.querySelector('p, blockquote, h1, h2, h3, h4, h5, h6')) return;
      if ((block.tagName === 'TD' || block.tagName === 'TH' || block.tagName === 'CAPTION' || block.tagName === 'DD') && block.querySelector('p, h1, h2, h3, h4, h5, h6, blockquote, li, pre')) return;
      if (!block.textContent || !block.textContent.trim()) {
        if (!block.querySelector('mjx-container, img, audio')) return;
      }
      ensureBlockId(block);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vhe-inline-add';
      btn.setAttribute('contenteditable', 'false');
      btn.setAttribute('data-vhe-internal', 'add-btn');
      btn.setAttribute('tabindex', '-1');
      btn.setAttribute('title', 'Insert block or media after this block');
      btn.setAttribute('aria-label', 'Insert block or media after this ' + block.tagName.toLowerCase());
      btn.textContent = '+';
      block.appendChild(btn);
    });
  }

  function serializeCleanBody(includeEditingStrip) {
    var clone = document.body.cloneNode(true);
    clone.querySelectorAll('[data-vhe-internal], [data-vne-control], .vhe-inline-add').forEach(function (n) { n.remove(); });
    unprotectRawMath(clone);
    var editorClasses = { 'vhe-editing': 1, 'vhe-selected': 1, 'vhe-inline-add': 1 };
    var editorAttrs = {
      'data-vhe-block-id': 1,
      'data-vhe-media-id': 1,
      'data-vhe-math-id': 1,
      'data-vhe-math-raw': 1,
      'data-vhe-internal': 1,
      'data-vhe-active': 1,
      'data-vhe-wrap': 1
    };
    var all = [clone].concat(Array.prototype.slice.call(clone.querySelectorAll('*')));
    all.forEach(function (el) {
      if (!el || el.nodeType !== 1) return;
      if (el.classList && el.classList.contains('vhe-editing')) {
        el.removeAttribute('contenteditable');
      }
      if (el.classList && el.classList.length) {
        Array.prototype.slice.call(el.classList).forEach(function (c) {
          if (editorClasses[c] || c.indexOf('vne-') === 0) el.classList.remove(c);
        });
        if (el.classList.length === 0) el.removeAttribute('class');
      }
      if (includeEditingStrip && el.attributes) {
        Array.prototype.slice.call(el.attributes).forEach(function (a) {
          if (editorAttrs[a.name] || a.name.indexOf('data-vne-') === 0) {
            el.removeAttribute(a.name);
          }
        });
      }
    });
    return clone.innerHTML;
  }

  function collectStats() {
    var disabledScripts = document.querySelectorAll('template[data-vhe-disabled-script]').length;
    var mathNodes = Array.prototype.slice.call(
      document.querySelectorAll('.fx-math-node, mjx-container, .MathJax, script[type^="math/tex"]')
    ).filter(function (el) {
      if (el.classList && el.classList.contains('fx-math-node')) return true;
      var parentMath = el.parentElement && el.parentElement.closest ? el.parentElement.closest('.fx-math-node') : null;
      return !parentMath;
    });
    var mathContainers = mathNodes.length;
    var hasMathScript = Array.from(document.querySelectorAll('script')).some(function (s) {
      return /mathjax/i.test(s.getAttribute('src') || '') || /\\bMathJax\\b/.test(s.textContent || '');
    });
    var externalUrls = [];
    document.querySelectorAll('img[src], audio[src], source[src], link[href]').forEach(function (el) {
      var raw = (el.getAttribute('src') || el.getAttribute('href') || '').trim();
      if (!raw || raw.startsWith('data:') || raw.startsWith('blob:') || raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('//') || raw.startsWith('#')) return;
      if (externalUrls.indexOf(raw) === -1) externalUrls.push(raw);
    });
    var rawMathCount = 0;
    if (mathContainers === 0 && document.body) {
      var bodyClone = document.body.cloneNode(true);
      bodyClone.querySelectorAll('[data-vhe-internal], .vhe-inline-add').forEach(function (n) { n.remove(); });
      var rawMatches = (bodyClone.textContent || '').match(LATEX_RE);
      rawMathCount = rawMatches ? rawMatches.length : 0;
    }
    var plainText = document.body ? (document.body.innerText || document.body.textContent || '').trim() : '';
    var wordCount = plainText ? plainText.split(/\\s+/).filter(Boolean).length : 0;
    var readingTimeMinutes = wordCount > 0 ? Math.max(1, Math.ceil(wordCount / 180)) : 0;
    return {
      headingCount: document.body.querySelectorAll('h1,h2,h3,h4,h5,h6').length,
      paragraphCount: document.body.querySelectorAll('p').length,
      imageCount: document.body.querySelectorAll('img').length,
      audioCount: document.body.querySelectorAll('audio').length,
      tableCount: document.body.querySelectorAll('table').length,
      hasMathJax: hasMathScript || mathContainers > 0 || rawMathCount > 0,
      mathCount: Math.max(mathContainers, rawMathCount),
      wordCount: wordCount,
      readingTimeMinutes: readingTimeMinutes,
      externalAssetUrls: externalUrls,
      disabledScriptCount: disabledScripts
    };
  }

  function commitDocument(reason) {
    post({
      type: 'VHE_DOCUMENT_COMMIT',
      bodyHtml: serializeCleanBody(false),
      stats: collectStats(),
      reason: reason
    });
  }

  function findEditableBlock(node) {
    var n = node, guard = 0;
    while (n && n.nodeType === 1 && guard++ < 200) {
      if (n.hasAttribute('data-vhe-internal')) return null;
      if (n.tagName === 'MJX-CONTAINER' || n.hasAttribute('data-vhe-math-raw')) return null;
      if (n.tagName === 'BUTTON' || FORBIDDEN_TAGS.has(n.tagName)) return null;
      if (n.matches && n.matches(EDITABLE_SELECTOR)) return n;
      n = n.parentElement;
    }
    return null;
  }

  function getActiveFormatState() {
    var sel = window.getSelection();
    var node = sel && sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
    if (node && node.nodeType === 3) node = node.parentElement;
    var el = node && node.nodeType === 1 ? node : null;
    var linkEl = el && el.closest ? el.closest('a') : null;
    return {
      bold: !!(el && el.closest && el.closest('b, strong')),
      italic: !!(el && el.closest && el.closest('i, em')),
      underline: !!(el && el.closest && el.closest('u')),
      subscript: !!(el && el.closest && el.closest('sub')),
      superscript: !!(el && el.closest && el.closest('sup')),
      link: !!linkEl,
      linkHref: linkEl ? linkEl.getAttribute('href') : null
    };
  }

  function getSelectionRectInfo() {
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) {
      return { rect: null, hasTextSelection: false };
    }
    var range = sel.getRangeAt(0);
    if (!editingEl || !editingEl.contains(range.commonAncestorContainer)) {
      return { rect: null, hasTextSelection: false };
    }
    var r = range.getBoundingClientRect();
    if (!r || (r.width === 0 && r.height === 0)) {
      return { rect: null, hasTextSelection: false };
    }
    return {
      rect: { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom },
      hasTextSelection: true
    };
  }

  function placeCaretAtPoint(el, x, y) {
    var sel = window.getSelection();
    if (!sel) return;
    var range = null;
    try {
      if (typeof x === 'number' && typeof document.caretRangeFromPoint === 'function') {
        range = document.caretRangeFromPoint(x, y);
      } else if (typeof x === 'number' && typeof document.caretPositionFromPoint === 'function') {
        var pos = document.caretPositionFromPoint(x, y);
        if (pos) {
          range = document.createRange();
          range.setStart(pos.offsetNode, pos.offset);
          range.collapse(true);
        }
      }
    } catch (e) { range = null; }
    sel.removeAllRanges();
    if (range && el.contains(range.startContainer) && !isInMath(range.startContainer)) {
      sel.addRange(range);
    } else {
      var r = document.createRange();
      r.selectNodeContents(el);
      r.collapse(false);
      sel.addRange(r);
    }
  }

  function buildImageSelectionPayload(img) {
    var id = ensureMediaId(img);
    var wrap = img.closest ? img.closest('figure[data-vhe-wrap="image"], figure[data-vne-wrap="image"], figure') : null;
    var captionEl = wrap ? wrap.querySelector('figcaption') : null;
    var rect = img.getBoundingClientRect();
    var parentRect = img.parentElement ? img.parentElement.getBoundingClientRect() : rect;
    var align = 'center';
    if (img.style.marginLeft === '0px' || img.style.marginLeft === '0') {
      align = 'left';
    } else if (img.style.marginRight === '0px' || img.style.marginRight === '0') {
      align = 'right';
    } else if (wrap && (wrap.style.textAlign === 'left' || wrap.style.textAlign === 'right' || wrap.style.textAlign === 'center')) {
      align = wrap.style.textAlign;
    }
    var pct = null;
    if (parentRect.width > 0 && rect.width > 0) {
      pct = Math.min(100, Math.max(10, Math.round((rect.width / parentRect.width) * 100)));
    }
    return {
      kind: 'image',
      mediaId: id,
      src: img.getAttribute('src') || '',
      alt: img.getAttribute('alt') || '',
      widthPx: Math.round(rect.width),
      naturalWidth: img.naturalWidth || Math.round(rect.width),
      naturalHeight: img.naturalHeight || Math.round(rect.height),
      widthPercent: pct,
      align: align,
      caption: captionEl ? (captionEl.textContent || '') : '',
      rect: toRect(img)
    };
  }

  function buildAudioSelectionPayload(audio) {
    return {
      kind: 'audio',
      mediaId: ensureMediaId(audio),
      src: audio.getAttribute('src') || '',
      title: audio.getAttribute('title') || '',
      rect: toRect(audio)
    };
  }

  function ensureResizeBox() {
    if (resizeBox && resizeBox.isConnected) return resizeBox;
    resizeBox = document.createElement('div');
    resizeBox.id = 'vhe-resize-box';
    resizeBox.setAttribute('data-vhe-internal', 'resize-box');
    ['nw', 'ne', 'sw', 'se'].forEach(function (corner) {
      var h = document.createElement('div');
      h.className = 'vhe-handle';
      h.setAttribute('data-corner', corner);
      h.addEventListener('pointerdown', onResizePointerDown);
      resizeBox.appendChild(h);
    });
    document.body.appendChild(resizeBox);
    return resizeBox;
  }

  function findDeletableElement(node) {
    if (!node || node.nodeType !== 1) return null;
    if (node.closest && node.closest('[data-vhe-internal]')) return null;
    if (isInMath(node)) return null;
    var media = node.closest ? node.closest('img, audio') : null;
    if (media) {
      var fig = media.parentElement && media.parentElement.tagName === 'FIGURE' && media.parentElement.querySelectorAll('img,audio,video').length === 1
        ? media.parentElement
        : null;
      return fig || media;
    }
    var found = node.closest ? node.closest(DELETABLE_SELECTOR) : null;
    if (!found || found === document.body || found === document.documentElement) return null;
    return found;
  }

  function deleteElementNode(target) {
    if (!target || !target.isConnected || target === document.body) return;
    if (editingEl && (editingEl === target || target.contains(editingEl))) {
      clearTimeout(typingCommitTimer);
      typingCommitTimer = null;
      editingEl.removeAttribute('contenteditable');
      editingEl.classList.remove('vhe-editing');
      editingEl = null;
      editStartHtml = '';
    }
    if (selectedMediaEl && (selectedMediaEl === target || target.contains(selectedMediaEl))) {
      clearMediaSelection();
    }
    if (selectedMathEl && (selectedMathEl === target || target.contains(selectedMathEl))) {
      clearMathNodeSelection();
    }
    if (lastActiveBlockEl && (lastActiveBlockEl === target || target.contains(lastActiveBlockEl))) {
      lastActiveBlockEl = null;
    }
    if (insertAnchor && (insertAnchor === target || target.contains(insertAnchor))) {
      insertAnchor = null;
    }
    if (hoveredBlockEl && (hoveredBlockEl === target || target.contains(hoveredBlockEl))) {
      hoveredBlockEl = null;
    }
    if (target.parentNode) {
      target.parentNode.removeChild(target);
    }
    updateBlockDeleteBtn(null);
    injectInlineAddButtons();
    commitDocument('text');
    post({ type: 'VHE_SELECTION_CHANGE', selected: null, hoveredBlock: null });
  }

  function ensureBlockDeleteBtn() {
    if (blockDeleteBtn && blockDeleteBtn.isConnected) return blockDeleteBtn;
    blockDeleteBtn = document.createElement('button');
    blockDeleteBtn.type = 'button';
    blockDeleteBtn.id = 'vhe-block-delete-btn';
    blockDeleteBtn.setAttribute('data-vhe-internal', 'block-delete');
    blockDeleteBtn.setAttribute('contenteditable', 'false');
    blockDeleteBtn.setAttribute('tabindex', '-1');
    blockDeleteBtn.setAttribute('title', 'Delete element');
    blockDeleteBtn.setAttribute('aria-label', 'Delete HTML element');
    blockDeleteBtn.textContent = '×';
    blockDeleteBtn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
    });
    blockDeleteBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      deleteElementNode(deleteTargetEl);
    });
    document.body.appendChild(blockDeleteBtn);
    return blockDeleteBtn;
  }

  function updateBlockDeleteBtn(target) {
    var btn = ensureBlockDeleteBtn();
    if (mode !== 'edit' || !target || !target.isConnected || target === document.body) {
      deleteTargetEl = null;
      btn.style.display = 'none';
      return;
    }
    deleteTargetEl = target;
    var r = target.getBoundingClientRect();
    if (!r || (r.width === 0 && r.height === 0)) {
      btn.style.display = 'none';
      return;
    }
    var top = Math.max(4, Math.min(window.innerHeight - 28, r.top - 9));
    var left = Math.max(4, Math.min(window.innerWidth - 28, r.right - 12));
    btn.style.display = 'flex';
    btn.style.top = top + 'px';
    btn.style.left = left + 'px';
  }

  function updateResizeBox() {
    if (!resizeBox) return;
    if (mode !== 'edit' || !selectedMediaEl || !selectedMediaEl.isConnected || selectedMediaEl.tagName !== 'IMG') {
      resizeBox.style.display = 'none';
      return;
    }
    var r = selectedMediaEl.getBoundingClientRect();
    resizeBox.style.display = 'block';
    resizeBox.style.left = r.left + 'px';
    resizeBox.style.top = r.top + 'px';
    resizeBox.style.width = r.width + 'px';
    resizeBox.style.height = r.height + 'px';
  }

  function onResizePointerDown(e) {
    if (!selectedMediaEl || selectedMediaEl.tagName !== 'IMG') return;
    e.preventDefault();
    e.stopPropagation();
    var corner = e.currentTarget.getAttribute('data-corner');
    var rect = selectedMediaEl.getBoundingClientRect();
    var parentRect = selectedMediaEl.parentElement ? selectedMediaEl.parentElement.getBoundingClientRect() : rect;
    activeDrag = {
      img: selectedMediaEl,
      corner: corner,
      startX: e.clientX,
      startWidth: rect.width,
      maxWidth: Math.max(parentRect.width || 960, 240),
      pointerId: e.pointerId
    };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
    window.addEventListener('pointermove', onResizePointerMove, true);
    window.addEventListener('pointerup', onResizePointerUp, true);
    window.addEventListener('pointercancel', onResizePointerUp, true);
  }

  function onResizePointerMove(e) {
    if (!activeDrag) return;
    var dx = e.clientX - activeDrag.startX;
    var sign = (activeDrag.corner === 'nw' || activeDrag.corner === 'sw') ? -1 : 1;
    var nextW = Math.round(Math.min(Math.max(activeDrag.startWidth + dx * sign, 48), activeDrag.maxWidth));
    activeDrag.img.style.maxWidth = '100%';
    activeDrag.img.style.width = nextW + 'px';
    activeDrag.img.style.height = 'auto';
    activeDrag.img.style.imageRendering = 'auto';
    updateResizeBox();
    scheduleRectSync();
  }

  function onResizePointerUp() {
    if (!activeDrag) return;
    var img = activeDrag.img;
    activeDrag = null;
    window.removeEventListener('pointermove', onResizePointerMove, true);
    window.removeEventListener('pointerup', onResizePointerUp, true);
    window.removeEventListener('pointercancel', onResizePointerUp, true);
    commitDocument('media');
    post({
      type: 'VHE_SELECTION_CHANGE',
      selected: buildImageSelectionPayload(img),
      hoveredBlock: hoveredBlockEl ? {
        blockId: ensureBlockId(hoveredBlockEl),
        tagName: hoveredBlockEl.tagName,
        rect: toRect(hoveredBlockEl)
      } : null
    });
  }

  function clearMediaSelection() {
    if (selectedMediaEl) {
      selectedMediaEl.classList.remove('vhe-selected');
      selectedMediaEl = null;
    }
    updateResizeBox();
  }

  function clearMathNodeSelection() {
    if (selectedMathEl) {
      selectedMathEl.classList.remove('vhe-selected');
      selectedMathEl = null;
    }
  }

  function extractMathNodeMeta(el) {
    var latex = el.getAttribute('data-math-latex') || '';
    var isDisplay = el.getAttribute('data-math-mode') === 'display' ||
      el.getAttribute('data-math-display') === 'true';
    var rawMeta = el.getAttribute('data-math-meta');
    if (rawMeta) {
      try {
        var parsed = JSON.parse(rawMeta);
        if (parsed && parsed.type === 'math') {
          if (typeof parsed.latex === 'string') latex = parsed.latex;
          if (typeof parsed.displayMode === 'boolean') isDisplay = parsed.displayMode;
          else if (parsed.displayMode === 'display') isDisplay = true;
          else if (parsed.displayMode === 'inline') isDisplay = false;
        }
      } catch (e) {}
    }
    return { latex: latex, displayMode: isDisplay ? 'display' : 'inline' };
  }

  function selectMathNode(el) {
    if (!el || !el.isConnected || mode !== 'edit') return;
    finishEditing(false);
    clearMediaSelection();
    clearMathNodeSelection();
    selectedMathEl = el;
    el.classList.add('vhe-selected');
    var mathId = ensureMathId(el);
    var meta = extractMathNodeMeta(el);
    updateBlockDeleteBtn(findDeletableElement(el) || el);
    post({
      type: 'VHE_SELECTION_CHANGE',
      selected: {
        kind: 'math',
        mathId: mathId,
        latex: meta.latex,
        displayMode: meta.displayMode,
        rect: toRect(el)
      },
      hoveredBlock: hoveredBlockEl && hoveredBlockEl.isConnected ? {
        blockId: ensureBlockId(hoveredBlockEl),
        tagName: hoveredBlockEl.tagName,
        rect: toRect(hoveredBlockEl)
      } : null
    });
  }

  function finishEditing(skipCommit) {
    clearTimeout(typingCommitTimer);
    typingCommitTimer = null;
    if (!editingEl) return;
    var target = editingEl;
    editingEl = null;
    lastSavedRange = null;

    target.removeAttribute('contenteditable');
    target.classList.remove('vhe-editing');
    unprotectRawMath(target);

    var changed = !skipCommit && target.innerHTML !== editStartHtml;
    editStartHtml = '';
    injectInlineAddButtons();
    if (changed) {
      commitDocument('text');
      refreshMathJax(target);
    }
  }

  function startEditing(block, x, y) {
    if (!block || !block.isConnected || mode !== 'edit') return;
    if (editingEl === block) return;

    finishEditing(false);
    clearMediaSelection();
    clearMathNodeSelection();

    // Remove inline + button inside the actively edited block so caret/Enter/Backspace stay clean
    block.querySelectorAll(':scope > .vhe-inline-add').forEach(function (btn) { btn.remove(); });

    editStartHtml = serializeElementCleanInner(block);
    protectRawMath(block);
    editingEl = block;
    lastActiveBlockEl = block;
    hoveredBlockEl = block;

    var blockId = ensureBlockId(block);
    block.setAttribute('contenteditable', 'true');
    block.classList.add('vhe-editing');
    updateBlockDeleteBtn(block);

    try { block.focus({ preventScroll: true }); } catch (e) { block.focus(); }
    placeCaretAtPoint(block, x, y);
    saveEditingRange();

    post({
      type: 'VHE_SELECTION_CHANGE',
      selected: {
        kind: 'text',
        blockId: blockId,
        tagName: block.tagName,
        rect: toRect(block),
        selectionRect: null,
        hasTextSelection: false,
        formats: getActiveFormatState(),
        isEditing: true
      },
      hoveredBlock: {
        blockId: blockId,
        tagName: block.tagName,
        rect: toRect(block)
      }
    });
  }

  function serializeElementCleanInner(el) {
    var clone = el.cloneNode(true);
    clone.querySelectorAll('[data-vhe-internal], .vhe-inline-add').forEach(function (n) { n.remove(); });
    unprotectRawMath(clone);
    return clone.innerHTML;
  }

  function selectMedia(el) {
    if (!el || !el.isConnected || mode !== 'edit') return;
    finishEditing(false);
    clearMediaSelection();
    clearMathNodeSelection();
    selectedMediaEl = el;
    el.classList.add('vhe-selected');
    ensureResizeBox();
    updateResizeBox();
    updateBlockDeleteBtn(findDeletableElement(el) || el);

    var payload = el.tagName === 'IMG'
      ? buildImageSelectionPayload(el)
      : buildAudioSelectionPayload(el);

    post({
      type: 'VHE_SELECTION_CHANGE',
      selected: payload,
      hoveredBlock: hoveredBlockEl && hoveredBlockEl.isConnected ? {
        blockId: ensureBlockId(hoveredBlockEl),
        tagName: hoveredBlockEl.tagName,
        rect: toRect(hoveredBlockEl)
      } : null
    });
  }

  function focusCaretAtStart(el) {
    if (!el || !el.isConnected) return;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    var sel = window.getSelection();
    if (!sel) return;
    var range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function resolveInsertionPoint(startEl, liftOutOfList) {
    var node = (startEl && startEl.nodeType === 1 && document.body.contains(startEl)) ? startEl : document.body;
    var wrap = node.closest ? node.closest('[data-vhe-wrap],[data-vne-wrap]') : null;
    if (wrap) node = wrap;

    var parent = null, before = null;

    if (node.tagName === 'IMG' || node.tagName === 'AUDIO') {
      parent = node.parentElement;
      before = node.nextSibling;
    } else {
      var guard = 0;
      while (node && node !== document.body && INLINE_TAGS.has(node.tagName) && guard++ < 100) {
        node = node.parentElement;
      }
      if (!node) node = document.body;

      var tag = node.tagName;

      if (node === document.body) {
        parent = document.body;
        before = null;
      } else if (tag === 'LI') {
        if (liftOutOfList) {
          var list = node.closest('ul, ol, menu');
          if (list && list.parentElement) {
            parent = list.parentElement;
            before = list.nextSibling;
          } else {
            parent = node.parentElement;
            before = node.nextSibling;
          }
        } else {
          parent = node;
          before = null;
        }
      } else if (tag === 'DD') {
        parent = node;
        before = null;
      } else if (tag === 'DT') {
        var dl = node.closest('dl');
        if (dl && dl.parentElement) {
          parent = dl.parentElement;
          before = dl.nextSibling;
        } else {
          parent = node.parentElement;
          before = node.nextSibling;
        }
      } else if (
        tag === 'TD' || tag === 'TH' || tag === 'CAPTION' ||
        tag === 'TR' || tag === 'THEAD' || tag === 'TBODY' || tag === 'TFOOT' || tag === 'TABLE'
      ) {
        var table = tag === 'TABLE' ? node : node.closest('table');
        if (table && table.parentElement) {
          parent = table.parentElement;
          before = table.nextSibling;
        }
      } else {
        // Insert immediately after the clicked block (before its nextSibling)
        parent = node.parentElement;
        before = node.nextSibling;
      }
    }

    if (liftOutOfList && parent) {
      var cur = parent;
      var guardList = 0;
      while (cur && cur !== document.body && guardList++ < 100) {
        if (cur.tagName === 'UL' || cur.tagName === 'OL' || cur.tagName === 'MENU') {
          if (cur.parentElement) {
            parent = cur.parentElement;
            before = cur.nextSibling;
          }
          break;
        }
        cur = cur.parentElement;
      }
    }

    var guard2 = 0;
    while (parent && parent !== document.body && (INLINE_TAGS.has(parent.tagName) || INVALID_MEDIA_PARENTS.has(parent.tagName)) && guard2++ < 100) {
      before = parent.nextSibling;
      parent = parent.parentElement;
    }
    if (!parent || parent.nodeType !== 1) { parent = document.body; before = null; }
    return { parent: parent, before: before };
  }

  function insertNodeAtPoint(point, node) {
    if (!point || !point.parent) return false;
    if (point.before && point.before.parentNode === point.parent) {
      point.parent.insertBefore(node, point.before);
    } else {
      point.parent.appendChild(node);
    }
    return true;
  }

  function createBlockElement(kind) {
    var rootEl = null;
    var editTarget = null;
    if (kind === 'heading') {
      rootEl = document.createElement('h2');
      editTarget = rootEl;
    } else if (kind === 'list') {
      rootEl = document.createElement('ul');
      var li = document.createElement('li');
      rootEl.appendChild(li);
      editTarget = li;
    } else if (kind === 'quote') {
      rootEl = document.createElement('blockquote');
      editTarget = rootEl;
    } else {
      rootEl = document.createElement('p');
      editTarget = rootEl;
    }
    return { rootEl: rootEl, editTarget: editTarget };
  }

  function insertBlock(kind, targetBlockId, fromToolbar) {
    if (mode !== 'edit') {
      mode = 'edit';
      document.documentElement.setAttribute('data-vhe-mode', 'edit');
    }
    var prevSelectedMedia = selectedMediaEl;
    var prevSelectedMath = selectedMathEl;
    var prevInsertAnchor = insertAnchor;
    var prevHovered = hoveredBlockEl;
    var prevEditing = editingEl;
    finishEditing(false);

    var anchor = null;
    if (targetBlockId) {
      anchor = document.querySelector('[data-vhe-block-id="' + targetBlockId + '"]');
    }
    if (!anchor) {
      if (fromToolbar) {
        anchor = prevEditing || prevSelectedMedia || prevSelectedMath || prevInsertAnchor || null;
      } else {
        anchor = prevInsertAnchor || prevEditing || prevSelectedMedia || prevSelectedMath || prevHovered;
      }
    }

    var listAnchorLi = null;
    if (kind === 'list' && anchor) {
      listAnchorLi = anchor.tagName === 'LI' ? anchor : (anchor.closest ? anchor.closest('li') : null);
    }

    if (listAnchorLi && listAnchorLi.parentElement && (listAnchorLi.parentElement.tagName === 'UL' || listAnchorLi.parentElement.tagName === 'OL' || listAnchorLi.parentElement.tagName === 'MENU')) {
      var nextLi = document.createElement('li');
      if (!insertNodeAtPoint({ parent: listAnchorLi.parentElement, before: listAnchorLi.nextSibling }, nextLi)) return;
      insertAnchor = null;
      ensureBlockId(nextLi);
      try { nextLi.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
      injectInlineAddButtons();
      commitDocument('text');
      startEditing(nextLi);
      focusCaretAtStart(nextLi);
      return;
    }

    var point = resolveInsertionPoint(anchor, false);
    if (!point || !point.parent) {
      post({ type: 'VHE_ERROR', message: 'Could not find a valid container for this block.' });
      return;
    }

    var created = createBlockElement(kind);
    if (!insertNodeAtPoint(point, created.rootEl)) return;

    insertAnchor = null;
    ensureBlockId(created.editTarget);
    try { created.rootEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    injectInlineAddButtons();
    commitDocument('text');
    startEditing(created.editTarget);
    focusCaretAtStart(created.editTarget);
  }

  function insertHtmlBlock(html, targetBlockId, fromToolbar) {
    if (!html || !document.body) return;
    if (mode !== 'edit') {
      mode = 'edit';
      document.documentElement.setAttribute('data-vhe-mode', 'edit');
    }
    var prevSelectedMedia = selectedMediaEl;
    var prevSelectedMath = selectedMathEl;
    var prevInsertAnchor = insertAnchor;
    var prevHovered = hoveredBlockEl;
    var prevEditing = editingEl;
    finishEditing(false);

    var anchor = null;
    if (targetBlockId) {
      anchor = document.querySelector('[data-vhe-block-id="' + targetBlockId + '"]');
    }
    if (!anchor) {
      if (fromToolbar) {
        anchor = prevEditing || prevSelectedMedia || prevSelectedMath || prevInsertAnchor || null;
      } else {
        anchor = prevInsertAnchor || prevEditing || prevSelectedMedia || prevSelectedMath || prevHovered;
      }
    }

    var point = resolveInsertionPoint(anchor, false);
    if (!point || !point.parent) return;

    var holder = document.createElement('div');
    holder.innerHTML = html;
    var firstEl = holder.firstElementChild;
    if (!firstEl) return;

    if (!insertNodeAtPoint(point, firstEl)) return;
    insertAnchor = null;
    ensureBlockId(firstEl);
    try { firstEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    injectInlineAddButtons();
    commitDocument('text');
    refreshMathJax(firstEl);
  }

  function resolveBlockAnchorForBeforeAfter(startEl) {
    var node = (startEl && startEl.nodeType === 1 && document.body.contains(startEl)) ? startEl : null;
    if (!node) return null;
    var guard = 0;
    while (node && node !== document.body && INLINE_TAGS.has(node.tagName) && guard++ < 100) {
      node = node.parentElement;
    }
    if (!node || node === document.body) return null;
    if (node.tagName === 'LI') {
      var list = node.closest('ul, ol, menu');
      if (list) node = list;
    } else if (
      node.tagName === 'TD' || node.tagName === 'TH' || node.tagName === 'CAPTION' ||
      node.tagName === 'TR' || node.tagName === 'THEAD' || node.tagName === 'TBODY' || node.tagName === 'TFOOT'
    ) {
      var tbl = node.closest('table');
      if (tbl) node = tbl;
    }
    return node;
  }

  function wrapStandaloneMathParagraph(mathEl) {
    var p = document.createElement('p');
    p.style.margin = '12px 0';
    p.appendChild(mathEl);
    return p;
  }

  function insertMathEquation(msg) {
    if (!msg || !msg.html || !document.body) return;
    if (mode !== 'edit') {
      mode = 'edit';
      document.documentElement.setAttribute('data-vhe-mode', 'edit');
    }

    var holder = document.createElement('div');
    holder.innerHTML = msg.html;
    var mathEl = holder.firstElementChild;
    if (!mathEl) return;
    ensureMathId(mathEl);

    var placement = msg.placement || 'cursor';
    var prevEditingEl = editingEl;
    var prevRange = lastSavedRange ? lastSavedRange.cloneRange() : null;
    var prevSelectedMath = selectedMathEl;
    var prevSelectedMedia = selectedMediaEl;
    var targetBlockEl = msg.targetBlockId
      ? document.querySelector('[data-vhe-block-id="' + msg.targetBlockId + '"]')
      : null;
    var anchorEl = targetBlockEl || prevEditingEl || prevSelectedMath || prevSelectedMedia || lastActiveBlockEl || hoveredBlockEl;

    var placedNode = mathEl;

    if (placement === 'replace') {
      var explicitMath = msg.targetMathId
        ? document.querySelector('[data-vhe-math-id="' + msg.targetMathId + '"]')
        : null;
      var mathTarget = explicitMath || prevSelectedMath;

      if (mathTarget && mathTarget.isConnected && mathTarget.parentNode) {
        finishEditing(false);
        mathTarget.parentNode.replaceChild(mathEl, mathTarget);
        placedNode = mathEl;
      } else if (prevSelectedMedia && prevSelectedMedia.isConnected && prevSelectedMedia.parentNode) {
        finishEditing(false);
        var mediaWrap = prevSelectedMedia.parentElement && prevSelectedMedia.parentElement.tagName === 'FIGURE' && prevSelectedMedia.parentElement.querySelectorAll('img,audio,video').length === 1
          ? prevSelectedMedia.parentElement
          : prevSelectedMedia;
        mediaWrap.parentNode.replaceChild(mathEl, mediaWrap);
        placedNode = mathEl;
      } else if (prevEditingEl && prevEditingEl.isConnected && prevRange && !prevRange.collapsed && prevEditingEl.contains(prevRange.commonAncestorContainer)) {
        prevRange.deleteContents();
        prevRange.insertNode(mathEl);
        finishEditing(false);
        placedNode = mathEl;
      } else if (anchorEl && anchorEl.isConnected && anchorEl.parentNode) {
        finishEditing(false);
        var wrappedReplace = wrapStandaloneMathParagraph(mathEl);
        anchorEl.parentNode.replaceChild(wrappedReplace, anchorEl);
        placedNode = wrappedReplace;
      } else {
        finishEditing(false);
        var fallbackWrap = wrapStandaloneMathParagraph(mathEl);
        document.body.appendChild(fallbackWrap);
        placedNode = fallbackWrap;
      }
    } else if (placement === 'cursor') {
      if (prevEditingEl && prevEditingEl.isConnected) {
        var r = prevRange && prevEditingEl.contains(prevRange.commonAncestorContainer) ? prevRange : null;
        if (!r) {
          r = document.createRange();
          r.selectNodeContents(prevEditingEl);
          r.collapse(false);
        }
        if (isInMath(r.startContainer)) {
          var existingMath = r.startContainer.nodeType === 1
            ? r.startContainer.closest('.fx-math-node, mjx-container, [data-vhe-math-raw]')
            : r.startContainer.parentElement && r.startContainer.parentElement.closest('.fx-math-node, mjx-container, [data-vhe-math-raw]');
          if (existingMath && existingMath.parentNode) {
            r = document.createRange();
            r.setStartAfter(existingMath);
            r.collapse(true);
          }
        }
        r.deleteContents();
        r.insertNode(mathEl);
        if (msg.displayMode === 'inline') {
          var spaceNode = document.createTextNode(' ');
          if (mathEl.parentNode) {
            mathEl.parentNode.insertBefore(spaceNode, mathEl.nextSibling);
          }
        }
        finishEditing(false);
        placedNode = mathEl;
      } else {
        finishEditing(false);
        var wrappedCursor = wrapStandaloneMathParagraph(mathEl);
        if (anchorEl && anchorEl.isConnected) {
          var cursorPt = resolveInsertionPoint(anchorEl, false);
          insertNodeAtPoint(cursorPt, wrappedCursor);
        } else {
          document.body.appendChild(wrappedCursor);
        }
        placedNode = wrappedCursor;
      }
    } else if (placement === 'above') {
      finishEditing(false);
      var wrappedAbove = wrapStandaloneMathParagraph(mathEl);
      var blockAbove = resolveBlockAnchorForBeforeAfter(anchorEl);
      if (blockAbove && blockAbove.parentElement) {
        blockAbove.parentElement.insertBefore(wrappedAbove, blockAbove);
      } else if (document.body.firstChild) {
        document.body.insertBefore(wrappedAbove, document.body.firstChild);
      } else {
        document.body.appendChild(wrappedAbove);
      }
      placedNode = wrappedAbove;
    } else {
      finishEditing(false);
      var wrappedBelow = wrapStandaloneMathParagraph(mathEl);
      var belowPoint = resolveInsertionPoint(anchorEl, false);
      insertNodeAtPoint(belowPoint, wrappedBelow);
      placedNode = wrappedBelow;
    }

    clearMediaSelection();
    clearMathNodeSelection();
    insertAnchor = null;
    try { placedNode.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    injectInlineAddButtons();
    commitDocument('text');
  }

  function insertMedia(targetBlockId, mediaKind, dataUrl) {
    var prevInsertAnchor = insertAnchor;
    var prevSelectedMedia = selectedMediaEl;
    var prevSelectedMath = selectedMathEl;
    var prevHovered = hoveredBlockEl;
    var prevEditing = editingEl;
    finishEditing(false);
    var anchor = targetBlockId
      ? document.querySelector('[data-vhe-block-id="' + targetBlockId + '"]')
      : null;
    if (!anchor) {
      anchor = prevInsertAnchor || prevEditing || prevSelectedMedia || prevSelectedMath || prevHovered;
    }
    var point = resolveInsertionPoint(anchor, false);
    if (!point || !point.parent) {
      post({ type: 'VHE_ERROR', message: 'Could not find a valid container for this media.' });
      return;
    }

    var mediaNode = null;

    if (mediaKind === 'image') {
      mediaNode = document.createElement('img');
      mediaNode.setAttribute('src', dataUrl);
      mediaNode.setAttribute('decoding', 'async');
      mediaNode.setAttribute('loading', 'eager');
      mediaNode.style.display = 'block';
      mediaNode.style.maxWidth = '100%';
      mediaNode.style.height = 'auto';
      mediaNode.style.margin = '12px auto';
      mediaNode.style.imageRendering = 'auto';
    } else {
      mediaNode = document.createElement('audio');
      mediaNode.setAttribute('controls', '');
      mediaNode.setAttribute('src', dataUrl);
      mediaNode.style.maxWidth = '100%';
    }

    insertNodeAtPoint(point, mediaNode);
    insertAnchor = null;

    try { mediaNode.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    injectInlineAddButtons();
    commitDocument('media');
    selectMedia(mediaNode);
  }

  function applyInlineFormat(command, href) {
    if (!editingEl) return;
    try { editingEl.focus({ preventScroll: true }); } catch (e) {}
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;

    // Prevent formatting commands from wrapping inside protected math containers
    var range = sel.getRangeAt(0);
    if (isInMath(range.startContainer) || isInMath(range.endContainer)) {
      return;
    }

    try {
      if (command === 'bold') document.execCommand('bold', false);
      else if (command === 'italic') document.execCommand('italic', false);
      else if (command === 'underline') document.execCommand('underline', false);
      else if (command === 'subscript') document.execCommand('subscript', false);
      else if (command === 'superscript') document.execCommand('superscript', false);
      else if (command === 'link' && href) {
        document.execCommand('createLink', false, href);
      } else if (command === 'unlink') {
        document.execCommand('unlink', false);
      }
    } catch (e) {}

    var selInfo = getSelectionRectInfo();
    post({
      type: 'VHE_TEXT_SELECTION_UPDATE',
      selectionRect: selInfo.rect,
      hasTextSelection: selInfo.hasTextSelection,
      formats: getActiveFormatState()
    });
    commitDocument('format');
  }

  function scheduleRectSync() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(function () {
      rafId = null;
      updateResizeBox();
      if (deleteTargetEl && deleteTargetEl.isConnected) {
        updateBlockDeleteBtn(deleteTargetEl);
      } else {
        updateBlockDeleteBtn(null);
      }
      var selectedRect = null;
      if (selectedMediaEl && selectedMediaEl.isConnected) {
        selectedRect = toRect(selectedMediaEl);
      } else if (selectedMathEl && selectedMathEl.isConnected) {
        selectedRect = toRect(selectedMathEl);
      } else if (editingEl && editingEl.isConnected) {
        selectedRect = toRect(editingEl);
      }
      var selInfo = editingEl ? getSelectionRectInfo() : { rect: null };
      var hb = (hoveredBlockEl && hoveredBlockEl.isConnected && mode === 'edit')
        ? { blockId: ensureBlockId(hoveredBlockEl), tagName: hoveredBlockEl.tagName, rect: toRect(hoveredBlockEl) }
        : null;
      post({
        type: 'VHE_RECTS_SYNC',
        selectedRect: selectedRect,
        selectionRect: selInfo.rect,
        hoveredBlock: hb
      });
    });
  }

  function handleParentMessage(msg) {
    if (!msg || msg.token !== TOKEN) return;
    switch (msg.type) {
      case 'VHE_SET_MODE': {
        mode = msg.mode;
        if (mode === 'edit') {
          document.documentElement.setAttribute('data-vhe-mode', 'edit');
          injectInlineAddButtons();
        } else {
          finishEditing(false);
          clearMediaSelection();
          clearMathNodeSelection();
          hoveredBlockEl = null;
          insertAnchor = null;
          updateBlockDeleteBtn(null);
          removeInlineAddButtons();
          document.documentElement.removeAttribute('data-vhe-mode');
        }
        scheduleRectSync();
        break;
      }
      case 'VHE_APPLY_FORMAT': {
        applyInlineFormat(msg.command, msg.href);
        break;
      }
      case 'VHE_INSERT_BLOCK': {
        insertBlock(msg.blockKind, msg.targetBlockId, msg.fromToolbar);
        break;
      }
      case 'VHE_INSERT_HTML_BLOCK': {
        insertHtmlBlock(msg.html, msg.targetBlockId, msg.fromToolbar);
        break;
      }
      case 'VHE_INSERT_MATH': {
        insertMathEquation(msg);
        break;
      }
      case 'VHE_INSERT_MEDIA': {
        insertMedia(msg.targetBlockId, msg.mediaKind, msg.dataUrl);
        break;
      }
      case 'VHE_REPLACE_MEDIA': {
        var target = document.querySelector('[data-vhe-media-id="' + msg.mediaId + '"]');
        if (target) {
          target.setAttribute('src', msg.dataUrl);
          commitDocument('media');
          selectMedia(target);
        }
        break;
      }
      case 'VHE_UPDATE_IMAGE': {
        var img = document.querySelector('[data-vhe-media-id="' + msg.mediaId + '"]');
        if (!img || img.tagName !== 'IMG') break;
        var patch = msg.patch || {};
        if (typeof patch.widthPx === 'number') {
          img.style.maxWidth = '100%';
          img.style.width = Math.round(patch.widthPx) + 'px';
          img.style.height = 'auto';
          img.style.imageRendering = 'auto';
        }
        if (typeof patch.widthPercent === 'number') {
          img.style.maxWidth = '100%';
          img.style.width = patch.widthPercent + '%';
          img.style.height = 'auto';
        }
        if (patch.align) {
          img.style.display = 'block';
          if (patch.align === 'left') { img.style.marginLeft = '0'; img.style.marginRight = 'auto'; }
          else if (patch.align === 'center') { img.style.marginLeft = 'auto'; img.style.marginRight = 'auto'; }
          else { img.style.marginLeft = 'auto'; img.style.marginRight = '0'; }
          var wrapAlign = img.closest('figure');
          if (wrapAlign) wrapAlign.style.textAlign = patch.align;
        }
        if (typeof patch.alt === 'string') {
          img.setAttribute('alt', patch.alt);
        }
        if (typeof patch.caption === 'string') {
          var trimmed = patch.caption.trim();
          var wrap = img.closest('figure[data-vhe-wrap="image"], figure[data-vne-wrap="image"], figure');
          if (!wrap && trimmed) {
            wrap = document.createElement('figure');
            wrap.setAttribute('data-vhe-wrap', 'image');
            wrap.style.margin = '16px 0';
            wrap.style.textAlign = 'center';
            if (img.parentNode) img.parentNode.insertBefore(wrap, img);
            wrap.appendChild(img);
          }
          if (wrap) {
            var cap = wrap.querySelector('figcaption');
            if (!trimmed) {
              if (cap) cap.remove();
            } else {
              if (!cap) { cap = document.createElement('figcaption'); wrap.appendChild(cap); }
              cap.textContent = trimmed;
              cap.style.fontSize = '0.9em';
              cap.style.color = '#475569';
              cap.style.marginTop = '6px';
            }
          }
        }
        commitDocument('media');
        selectMedia(img);
        break;
      }
      case 'VHE_DELETE_MEDIA': {
        var media = document.querySelector('[data-vhe-media-id="' + msg.mediaId + '"]');
        if (media) {
          var parentFig = media.parentElement && media.parentElement.tagName === 'FIGURE' && media.parentElement.querySelectorAll('img,audio,video').length === 1
            ? media.parentElement
            : null;
          var wrap = parentFig || (media.closest ? media.closest('[data-vhe-wrap], [data-vne-wrap]') : null);
          var nodeToRemove = wrap || media;
          if (nodeToRemove.parentNode) nodeToRemove.parentNode.removeChild(nodeToRemove);
          clearMediaSelection();
          commitDocument('media');
          post({ type: 'VHE_SELECTION_CHANGE', selected: null, hoveredBlock: null });
        }
        break;
      }
      case 'VHE_RESTORE_BODY': {
        finishEditing(true);
        clearMediaSelection();
        clearMathNodeSelection();
        hoveredBlockEl = null;
        insertAnchor = null;
        document.body.innerHTML = msg.bodyHtml;
        ensureResizeBox();
        ensureBlockDeleteBtn();
        injectInlineAddButtons();
        refreshMathJax(document.body);
        post({ type: 'VHE_SELECTION_CHANGE', selected: null, hoveredBlock: null });
        break;
      }
      case 'VHE_FINISH_EDITING': {
        finishEditing(false);
        break;
      }
      case 'VHE_CLEAR_SELECTION': {
        finishEditing(false);
        clearMediaSelection();
        clearMathNodeSelection();
        insertAnchor = null;
        updateBlockDeleteBtn(null);
        post({ type: 'VHE_SELECTION_CHANGE', selected: null, hoveredBlock: null });
        break;
      }
      case 'VHE_CLEAR_INSERT_ANCHOR': {
        insertAnchor = null;
        if (activeAddButtonEl) {
          activeAddButtonEl.removeAttribute('data-vhe-active');
          activeAddButtonEl = null;
        }
        break;
      }
      case 'VHE_REQUEST_EXPORT': {
        finishEditing(false);
        post({
          type: 'VHE_EXPORT_RESPONSE',
          requestId: msg.requestId,
          cleanBodyHtml: serializeCleanBody(true)
        });
        break;
      }
      case 'VHE_PING_RECTS': {
        scheduleRectSync();
        break;
      }
    }
  }

  document.addEventListener('pointermove', function (e) {
    if (mode !== 'edit' || activeDrag) return;
    if (e.pointerType === 'touch') return;
    var t = e.target;
    if (t && blockDeleteBtn && (t === blockDeleteBtn || blockDeleteBtn.contains(t))) {
      return;
    }
    var delEl = findDeletableElement(t);
    updateBlockDeleteBtn(delEl || editingEl || selectedMediaEl || selectedMathEl);
    var block = findEditableBlock(t);
    if (block === hoveredBlockEl) return;
    hoveredBlockEl = block;
    post({
      type: 'VHE_BLOCK_HOVER',
      block: block ? { blockId: ensureBlockId(block), tagName: block.tagName, rect: toRect(block) } : null
    });
  }, { passive: true });

  document.addEventListener('click', function (e) {
    if (mode !== 'edit') return;
    var t = e.target;
    if (!t || t.nodeType !== 1) return;

    var addBtn = t.closest ? t.closest('.vhe-inline-add') : null;
    if (addBtn) {
      e.preventDefault();
      e.stopPropagation();
      var ownerBlock = addBtn.parentElement;
      if (ownerBlock) {
        if (activeAddButtonEl && activeAddButtonEl !== addBtn) {
          activeAddButtonEl.removeAttribute('data-vhe-active');
        }
        activeAddButtonEl = addBtn;
        addBtn.setAttribute('data-vhe-active', 'true');
        hoveredBlockEl = ownerBlock;
        insertAnchor = ownerBlock;
        var bId = ensureBlockId(ownerBlock);
        post({
          type: 'VHE_OPEN_ADD_MENU',
          blockId: bId,
          tagName: ownerBlock.tagName,
          buttonRect: toRect(addBtn)
        });
      }
      return;
    }

    if (activeAddButtonEl) {
      activeAddButtonEl.removeAttribute('data-vhe-active');
      activeAddButtonEl = null;
    }
    insertAnchor = null;

    if (t.closest && t.closest('[data-vhe-internal]')) return;

    var mathNode = t.closest ? t.closest('.fx-math-node[data-math-latex], .fx-math-node[data-math-meta]') : null;
    if (mathNode) {
      e.preventDefault();
      selectMathNode(mathNode);
      return;
    }

    if (isInMath(t)) {
      e.preventDefault();
      return;
    }

    if (t.closest && t.closest('a')) {
      e.preventDefault();
    }

    var media = t.closest ? t.closest('img, audio') : null;
    if (media) {
      if (media.tagName === 'IMG') e.preventDefault();
      selectMedia(media);
      return;
    }

    if (t.closest && t.closest('button,input,select,textarea,option,script,style')) return;

    var block = findEditableBlock(t);
    if (block) {
      e.preventDefault();
      startEditing(block, e.clientX, e.clientY);
    } else {
      finishEditing(false);
      clearMediaSelection();
      clearMathNodeSelection();
      post({ type: 'VHE_SELECTION_CHANGE', selected: null, hoveredBlock: null });
    }
  }, true);

  document.addEventListener('dblclick', function (e) {
    if (mode !== 'edit') return;
    var t = e.target;
    if (!t || t.nodeType !== 1) return;
    var mathNode = t.closest ? t.closest('.fx-math-node[data-math-latex], .fx-math-node[data-math-meta]') : null;
    if (mathNode) {
      e.preventDefault();
      var mathId = ensureMathId(mathNode);
      var meta = extractMathNodeMeta(mathNode);
      post({
        type: 'VHE_OPEN_MATH_EDIT',
        mathId: mathId,
        latex: meta.latex,
        displayMode: meta.displayMode
      });
    }
  }, true);

  document.addEventListener('input', function () {
    if (!editingEl) return;
    saveEditingRange();
    clearTimeout(typingCommitTimer);
    typingCommitTimer = setTimeout(function () {
      if (!editingEl) return;
      var currentClean = serializeElementCleanInner(editingEl);
      if (currentClean !== editStartHtml) {
        editStartHtml = currentClean;
        commitDocument('text');
      }
    }, 650);
    scheduleRectSync();
  }, true);

  document.addEventListener('beforeinput', function (e) {
    if (!editingEl) return;
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    var range = sel.getRangeAt(0);
    if (isInMath(range.startContainer) || isInMath(range.endContainer)) {
      e.preventDefault();
    }
  }, true);

  document.addEventListener('keydown', function (e) {
    var mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Escape' && editingEl) {
      finishEditing(false);
      return;
    }
    if (mod && e.key === 'Enter' && editingEl) {
      e.preventDefault();
      finishEditing(false);
      return;
    }
    if (!editingEl && mod) {
      if (!e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        post({ type: 'VHE_SHORTCUT', shortcut: 'undo' });
      } else if (e.key === 'y' || e.key === 'Y' || (e.shiftKey && (e.key === 'z' || e.key === 'Z'))) {
        e.preventDefault();
        post({ type: 'VHE_SHORTCUT', shortcut: 'redo' });
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        post({ type: 'VHE_SHORTCUT', shortcut: 'export' });
      }
    }
  }, true);

  document.addEventListener('focusout', function (e) {
    if (!editingEl) return;
    saveEditingRange();
    var related = e.relatedTarget;
    if (related && editingEl.contains(related)) return;
    // If focus moved to another element inside the iframe, finish editing;
    // if relatedTarget is null (focus moved to parent UI toolbar), commit silently
    // while keeping editingEl ready for inline formatting commands.
    if (related) {
      finishEditing(false);
    } else {
      var currentClean = serializeElementCleanInner(editingEl);
      if (currentClean !== editStartHtml) {
        editStartHtml = currentClean;
        commitDocument('text');
      }
    }
  }, true);

  document.addEventListener('paste', function (e) {
    if (!editingEl) return;
    e.preventDefault();
    var data = e.clipboardData || window.clipboardData;
    var text = data ? data.getData('text/plain') : '';
    if (!text) return;
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    var range = sel.getRangeAt(0);
    if (isInMath(range.startContainer)) return;
    range.deleteContents();
    var node = document.createTextNode(text);
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }, true);

  document.addEventListener('selectionchange', function () {
    if (!editingEl) return;
    saveEditingRange();
    var selInfo = getSelectionRectInfo();
    post({
      type: 'VHE_TEXT_SELECTION_UPDATE',
      selectionRect: selInfo.rect,
      hasTextSelection: selInfo.hasTextSelection,
      formats: getActiveFormatState()
    });
  });

  window.addEventListener('scroll', scheduleRectSync, true);
  window.addEventListener('resize', scheduleRectSync);
  window.addEventListener('load', function () {
    if (mode === 'edit') {
      injectInlineAddButtons();
    }
  });

  function onHandshake(event) {
    if (event.source !== window.parent) return;
    var data = event.data;
    if (!data || data.type !== 'VHE_INIT_PORT' || data.token !== TOKEN || !event.ports || !event.ports[0]) {
      return;
    }
    window.removeEventListener('message', onHandshake);
    port = event.ports[0];
    port.onmessage = function (ev) { handleParentMessage(ev.data); };
    port.start();
    if (mode === 'edit') {
      document.documentElement.setAttribute('data-vhe-mode', 'edit');
    }
    while (pendingMessages.length > 0) {
      port.postMessage(pendingMessages.shift());
    }
  }

  window.addEventListener('message', onHandshake);

  function notifyReady() {
    ensureResizeBox();
    ensureBlockDeleteBtn();
    injectInlineAddButtons();
    post({
      type: 'VHE_BRIDGE_READY',
      stats: collectStats(),
      initialBodyHtml: serializeCleanBody(false)
    });
  }

  // Signal parent immediately that the loaded srcDoc bridge is active and awaiting port transfer
  try {
    window.parent.postMessage({ type: 'VHE_BRIDGE_HELLO', token: TOKEN }, '*');
  } catch (e) {}

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', notifyReady);
  } else {
    notifyReady();
  }
})();`;
}
