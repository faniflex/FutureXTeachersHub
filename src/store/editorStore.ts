import { create } from 'zustand';
import type {
  BlockKind,
  DocumentStats,
  EditorMode,
  HoveredBlock,
  MathPlacementMode,
  ParsedHtmlDocument,
  PendingMathEdit,
  RecentDocumentItem,
  Rect,
  SelectedElement,
  ThemeMode,
  WorkspaceSection,
} from '@/types/editor';
import { buildPersistedMathHtml } from '@/services/mathJaxRenderer';
import type { ParentCommand } from '@/types/messages';
import {
  clearAllRecentLessons,
  loadAllRecentLessons,
  readRecentsSnapshotSync,
  removeRecentLesson,
  saveRecentLesson,
} from '@/services/recentBrowserStorage';

export interface AddMenuTarget {
  blockId: string;
  tagName: string;
  buttonRect: Rect;
  openedAt: number;
}

type BridgeSender = (msg: ParentCommand) => void;

const THEME_STORAGE_KEY = 'fxth_theme';

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function applyThemeClass(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

function readInitialRecents(): RecentDocumentItem[] {
  return readRecentsSnapshotSync();
}

const initialTheme = readInitialTheme();
applyThemeClass(initialTheme);

interface EditorState {
  rawSourceHtml: string | null;
  parsedDoc: ParsedHtmlDocument | null;
  filename: string;
  mode: EditorMode;
  activeSection: WorkspaceSection;
  theme: ThemeMode;
  isSidebarCollapsed: boolean;
  isMobileNavOpen: boolean;
  recentDocuments: RecentDocumentItem[];
  zoom: number;
  fitToWidth: boolean;
  runScripts: boolean;
  protectMath: boolean;
  stats: DocumentStats | null;
  selectedElement: SelectedElement | null;
  hoveredBlock: HoveredBlock | null;
  addMenuTarget: AddMenuTarget | null;
  insertAnchorBlockId: string | null;
  pendingMathEdit: PendingMathEdit | null;
  isEquationBuilderOpen: boolean;
  isSidePanelOpen: boolean;
  isMobileDrawerOpen: boolean;
  isExportDialogOpen: boolean;
  isImportDialogOpen: boolean;
  isLoading: boolean;
  isDirty: boolean;
  iframeRevision: number;
  bridgeSend: BridgeSender | null;
  focusIframe: (() => void) | null;

  setDocument: (params: {
    rawSourceHtml: string;
    parsedDoc: ParsedHtmlDocument;
    filename: string;
  }) => void;
  updateParsedBodyForReload: (bodyHtml: string, parsedDoc: ParsedHtmlDocument) => void;
  clearDocument: () => void;
  setMode: (mode: EditorMode) => void;
  setActiveSection: (section: WorkspaceSection) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
  hydrateRecentDocuments: () => Promise<void>;
  syncCurrentLessonToBrowserData: (bodyHtml: string, stats: DocumentStats) => void;
  deleteRecentDocument: (filename: string) => Promise<void>;
  clearRecentDocuments: () => Promise<void>;
  setZoom: (zoom: number) => void;
  setFitToWidth: (fit: boolean) => void;
  setRunScripts: (enabled: boolean) => void;
  setProtectMath: (enabled: boolean) => void;
  setStats: (stats: DocumentStats) => void;
  setSelectedElement: (el: SelectedElement | null) => void;
  setHoveredBlock: (block: HoveredBlock | null) => void;
  setAddMenuTarget: (target: AddMenuTarget | null) => void;
  setInsertAnchorBlockId: (blockId: string | null) => void;
  openMathEditorForNode: (payload: PendingMathEdit) => void;
  clearPendingMathEdit: () => void;
  setEquationBuilderOpen: (open: boolean) => void;
  setSidePanelOpen: (open: boolean) => void;
  setMobileDrawerOpen: (open: boolean) => void;
  setExportDialogOpen: (open: boolean) => void;
  setImportDialogOpen: (open: boolean) => void;
  setLoading: (loading: boolean) => void;
  setDirty: (dirty: boolean) => void;
  setBridgeSend: (sender: BridgeSender | null) => void;
  setFocusIframe: (focusFn: (() => void) | null) => void;
  sendToIframe: (msg: ParentCommand) => void;
  insertBlock: (
    kind: BlockKind,
    options?: { targetBlockId?: string | null; fromToolbar?: boolean },
  ) => void;
  insertHtmlBlock: (
    html: string,
    options?: { targetBlockId?: string | null; fromToolbar?: boolean },
  ) => void;
  insertMathEquation: (params: {
    placement: MathPlacementMode;
    latex: string;
    svgHtml: string;
    displayMode: 'inline' | 'display';
    targetBlockId?: string | null;
    targetMathId?: string | null;
  }) => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  rawSourceHtml: null,
  parsedDoc: null,
  filename: 'notes.html',
  mode: 'edit',
  activeSection: 'editor',
  theme: initialTheme,
  isSidebarCollapsed: false,
  isMobileNavOpen: false,
  recentDocuments: readInitialRecents(),
  zoom: 100,
  fitToWidth: true,
  runScripts: true,
  protectMath: true,
  stats: null,
  selectedElement: null,
  hoveredBlock: null,
  addMenuTarget: null,
  insertAnchorBlockId: null,
  pendingMathEdit: null,
  isEquationBuilderOpen: false,
  isSidePanelOpen: true,
  isMobileDrawerOpen: false,
  isExportDialogOpen: false,
  isImportDialogOpen: false,
  isLoading: false,
  isDirty: false,
  iframeRevision: 0,
  bridgeSend: null,
  focusIframe: null,

  setDocument: ({ rawSourceHtml, parsedDoc, filename }) =>
    set((state) => {
      const now = new Date().toISOString();
      const nextRecent: RecentDocumentItem = {
        id: `${filename}_${Date.now()}`,
        title: parsedDoc.title || filename,
        filename,
        subject: parsedDoc.hasMathJax ? 'Mathematics / STEM' : 'Lesson Notes',
        openedAt: now,
        updatedAt: now,
        html: rawSourceHtml,
      };
      const deduped = [
        nextRecent,
        ...state.recentDocuments.filter((d) => d.filename !== filename),
      ].slice(0, 12);

      void saveRecentLesson(nextRecent).then((stored) => {
        set({ recentDocuments: stored });
      });

      return {
        rawSourceHtml,
        parsedDoc,
        filename,
        mode: 'edit',
        activeSection: 'editor',
        recentDocuments: deduped,
        selectedElement: null,
        hoveredBlock: null,
        addMenuTarget: null,
        insertAnchorBlockId: null,
        stats: null,
        isDirty: false,
        iframeRevision: state.iframeRevision + 1,
      };
    }),

  updateParsedBodyForReload: (bodyHtml, parsedDoc) =>
    set((state) => ({
      parsedDoc: { ...parsedDoc, bodyHtml },
      selectedElement: null,
      hoveredBlock: null,
      addMenuTarget: null,
      insertAnchorBlockId: null,
      iframeRevision: state.iframeRevision + 1,
    })),

  clearDocument: () =>
    set((state) => ({
      rawSourceHtml: null,
      parsedDoc: null,
      filename: 'notes.html',
      stats: null,
      selectedElement: null,
      hoveredBlock: null,
      addMenuTarget: null,
      insertAnchorBlockId: null,
      isDirty: false,
      iframeRevision: state.iframeRevision + 1,
    })),

  setMode: (mode) => {
    set({
      mode,
      selectedElement: null,
      hoveredBlock: null,
      addMenuTarget: null,
      insertAnchorBlockId: null,
    });
    get().bridgeSend?.({ type: 'VHE_SET_MODE', mode });
  },

  setActiveSection: (activeSection) =>
    set({ activeSection, isMobileNavOpen: false }),

  setTheme: (theme) => {
    applyThemeClass(theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
    set({ theme });
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },

  setSidebarCollapsed: (isSidebarCollapsed) => set({ isSidebarCollapsed }),

  setMobileNavOpen: (isMobileNavOpen) => set({ isMobileNavOpen }),

  hydrateRecentDocuments: async () => {
    const items = await loadAllRecentLessons();
    set({ recentDocuments: items });
  },

  syncCurrentLessonToBrowserData: (bodyHtml, stats) => {
    const { parsedDoc, rawSourceHtml, filename, recentDocuments } = get();
    if (!parsedDoc || !filename) return;
    const prev = recentDocuments.find((d) => d.filename === filename);
    let updatedHtml = rawSourceHtml || prev?.html || '';
    if (updatedHtml) {
      const openMatch = /<body\b[^>]*>/i.exec(updatedHtml);
      const closeIdx = updatedHtml.toLowerCase().lastIndexOf('</body>');
      if (openMatch && closeIdx > openMatch.index) {
        const start = openMatch.index + openMatch[0].length;
        updatedHtml =
          updatedHtml.slice(0, start) + bodyHtml + updatedHtml.slice(closeIdx);
      }
    }
    const item: RecentDocumentItem = {
      id: prev?.id ?? `${filename}_${Date.now()}`,
      title: parsedDoc.title || filename,
      filename,
      subject: parsedDoc.hasMathJax ? 'Mathematics / STEM' : 'Lesson Notes',
      openedAt: prev?.openedAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      wordCount: stats.wordCount,
      mathCount: stats.mathCount,
      imageCount: stats.imageCount,
      audioCount: stats.audioCount,
      html: updatedHtml || undefined,
    };
    void saveRecentLesson(item).then((stored) => {
      set({ recentDocuments: stored });
    });
  },

  deleteRecentDocument: async (filename) => {
    const remaining = await removeRecentLesson(filename);
    set({ recentDocuments: remaining });
  },

  clearRecentDocuments: async () => {
    await clearAllRecentLessons();
    set({ recentDocuments: [] });
  },

  setZoom: (zoom) =>
    set({ zoom: Math.min(200, Math.max(50, zoom)), fitToWidth: false }),

  setFitToWidth: (fitToWidth) => set({ fitToWidth, zoom: 100 }),

  setRunScripts: (runScripts) => set({ runScripts }),

  setProtectMath: (protectMath) => set({ protectMath }),

  setStats: (stats) => set({ stats }),

  setSelectedElement: (selectedElement) => set({ selectedElement }),

  setHoveredBlock: (hoveredBlock) => set({ hoveredBlock }),

  setAddMenuTarget: (addMenuTarget) => set({ addMenuTarget }),

  setInsertAnchorBlockId: (insertAnchorBlockId) => set({ insertAnchorBlockId }),

  openMathEditorForNode: (pendingMathEdit) =>
    set({
      pendingMathEdit,
      activeSection: 'editor',
      isEquationBuilderOpen: true,
      isMobileNavOpen: false,
    }),

  clearPendingMathEdit: () => set({ pendingMathEdit: null }),

  setEquationBuilderOpen: (isEquationBuilderOpen) =>
    set((state) => ({
      isEquationBuilderOpen,
      pendingMathEdit: isEquationBuilderOpen ? state.pendingMathEdit : null,
    })),

  setSidePanelOpen: (isSidePanelOpen) => set({ isSidePanelOpen }),

  setMobileDrawerOpen: (isMobileDrawerOpen) => set({ isMobileDrawerOpen }),

  setExportDialogOpen: (isExportDialogOpen) => set({ isExportDialogOpen }),

  setImportDialogOpen: (isImportDialogOpen) => set({ isImportDialogOpen }),

  setLoading: (isLoading) => set({ isLoading }),

  setDirty: (isDirty) => set({ isDirty }),

  setBridgeSend: (bridgeSend) => set({ bridgeSend }),

  setFocusIframe: (focusIframe) => set({ focusIframe }),

  sendToIframe: (msg) => {
    get().bridgeSend?.(msg);
  },

  insertBlock: (kind, options) => {
    const state = get();
    if (!state.parsedDoc) return;
    const targetBlockId =
      options?.targetBlockId !== undefined
        ? options.targetBlockId
        : state.insertAnchorBlockId;
    const fromToolbar = options?.fromToolbar ?? false;
    if (state.activeSection !== 'editor') {
      state.setActiveSection('editor');
    }
    if (state.mode !== 'edit') {
      state.setMode('edit');
    }
    state.setAddMenuTarget(null);
    state.setInsertAnchorBlockId(null);
    state.bridgeSend?.({
      type: 'VHE_INSERT_BLOCK',
      targetBlockId,
      blockKind: kind,
      fromToolbar,
    });
    state.focusIframe?.();
  },

  insertHtmlBlock: (html, options) => {
    const state = get();
    if (!state.parsedDoc) return;
    const targetBlockId =
      options?.targetBlockId !== undefined
        ? options.targetBlockId
        : state.insertAnchorBlockId;
    const fromToolbar = options?.fromToolbar ?? true;
    if (state.activeSection !== 'editor') {
      state.setActiveSection('editor');
    }
    if (state.mode !== 'edit') {
      state.setMode('edit');
    }
    state.setAddMenuTarget(null);
    state.setInsertAnchorBlockId(null);
    state.bridgeSend?.({
      type: 'VHE_INSERT_HTML_BLOCK',
      targetBlockId,
      html,
      fromToolbar,
    });
    state.focusIframe?.();
  },

  insertMathEquation: ({
    placement,
    latex,
    svgHtml,
    displayMode,
    targetBlockId,
    targetMathId,
  }) => {
    const state = get();
    if (!state.parsedDoc) return;
    if (state.activeSection !== 'editor') {
      state.setActiveSection('editor');
    }
    if (state.mode !== 'edit') {
      state.setMode('edit');
    }
    state.setAddMenuTarget(null);
    state.setInsertAnchorBlockId(null);

    const resolvedTargetBlockId =
      targetBlockId !== undefined
        ? targetBlockId
        : state.selectedElement?.kind === 'text'
          ? state.selectedElement.blockId
          : state.insertAnchorBlockId;

    const resolvedTargetMathId =
      targetMathId !== undefined
        ? targetMathId
        : state.pendingMathEdit?.mathId ??
          (state.selectedElement?.kind === 'math'
            ? state.selectedElement.mathId
            : null);

    const html = buildPersistedMathHtml({
      latex,
      svgHtml,
      displayMode,
    });

    state.bridgeSend?.({
      type: 'VHE_INSERT_MATH',
      placement,
      latex,
      svgHtml,
      displayMode,
      html,
      targetBlockId: resolvedTargetBlockId ?? null,
      targetMathId: resolvedTargetMathId ?? null,
    });
    state.setSelectedElement(null);
    state.clearPendingMathEdit();
    set({ isEquationBuilderOpen: false });
    state.focusIframe?.();
  },
}));
