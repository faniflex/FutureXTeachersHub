import { create } from 'zustand';
import type {
  BlockKind,
  DocumentStats,
  EditorMode,
  HoveredBlock,
  ParsedHtmlDocument,
  RecentDocumentItem,
  Rect,
  SelectedElement,
  ThemeMode,
  WorkspaceSection,
} from '@/types/editor';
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
const PROFILE_STORAGE_KEY = 'fxth_teacher_profile';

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

function readInitialProfile(): { teacherName: string; teacherRole: string } {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        teacherName?: string;
        teacherRole?: string;
      };
      return {
        teacherName: parsed.teacherName || 'Dr. Elena Vance',
        teacherRole: parsed.teacherRole || 'STEM Curriculum Lead',
      };
    }
  } catch {
    // ignore
  }
  return {
    teacherName: 'Dr. Elena Vance',
    teacherRole: 'STEM Curriculum Lead',
  };
}

function readInitialRecents(): RecentDocumentItem[] {
  return readRecentsSnapshotSync();
}

const initialTheme = readInitialTheme();
applyThemeClass(initialTheme);
const initialProfile = readInitialProfile();

interface EditorState {
  rawSourceHtml: string | null;
  parsedDoc: ParsedHtmlDocument | null;
  filename: string;
  mode: EditorMode;
  activeSection: WorkspaceSection;
  theme: ThemeMode;
  teacherName: string;
  teacherRole: string;
  searchQuery: string;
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
  setTeacherProfile: (name: string, role: string) => void;
  setSearchQuery: (query: string) => void;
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
}

export const useEditorStore = create<EditorState>((set, get) => ({
  rawSourceHtml: null,
  parsedDoc: null,
  filename: 'notes.html',
  mode: 'edit',
  activeSection: 'editor',
  theme: initialTheme,
  teacherName: initialProfile.teacherName,
  teacherRole: initialProfile.teacherRole,
  searchQuery: '',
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

  setTeacherProfile: (teacherName, teacherRole) => {
    const cleanName = teacherName.trim() || 'Dr. Elena Vance';
    const cleanRole = teacherRole.trim() || 'STEM Curriculum Lead';
    try {
      localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify({ teacherName: cleanName, teacherRole: cleanRole }),
      );
    } catch {
      // ignore
    }
    set({ teacherName: cleanName, teacherRole: cleanRole });
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),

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
}));
