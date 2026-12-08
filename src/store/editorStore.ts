import { create } from 'zustand';
import type {
  BlockKind,
  DocumentStats,
  EditorMode,
  HoveredBlock,
  ParsedHtmlDocument,
  Rect,
  SelectedElement,
} from '@/types/editor';
import type { ParentCommand } from '@/types/messages';

export interface AddMenuTarget {
  blockId: string;
  tagName: string;
  buttonRect: Rect;
  openedAt: number;
}

type BridgeSender = (msg: ParentCommand) => void;

interface EditorState {
  rawSourceHtml: string | null;
  parsedDoc: ParsedHtmlDocument | null;
  filename: string;
  mode: EditorMode;
  zoom: number;
  fitToWidth: boolean;
  runScripts: boolean;
  protectMath: boolean;
  stats: DocumentStats | null;
  selectedElement: SelectedElement | null;
  hoveredBlock: HoveredBlock | null;
  addMenuTarget: AddMenuTarget | null;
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
  setZoom: (zoom: number) => void;
  setFitToWidth: (fit: boolean) => void;
  setRunScripts: (enabled: boolean) => void;
  setProtectMath: (enabled: boolean) => void;
  setStats: (stats: DocumentStats) => void;
  setSelectedElement: (el: SelectedElement | null) => void;
  setHoveredBlock: (block: HoveredBlock | null) => void;
  setAddMenuTarget: (target: AddMenuTarget | null) => void;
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
}

export const useEditorStore = create<EditorState>((set, get) => ({
  rawSourceHtml: null,
  parsedDoc: null,
  filename: 'notes.html',
  mode: 'edit',
  zoom: 100,
  fitToWidth: true,
  runScripts: true,
  protectMath: true,
  stats: null,
  selectedElement: null,
  hoveredBlock: null,
  addMenuTarget: null,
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
    set((state) => ({
      rawSourceHtml,
      parsedDoc,
      filename,
      mode: 'edit',
      selectedElement: null,
      hoveredBlock: null,
      addMenuTarget: null,
      stats: null,
      isDirty: false,
      iframeRevision: state.iframeRevision + 1,
    })),

  updateParsedBodyForReload: (bodyHtml, parsedDoc) =>
    set((state) => ({
      parsedDoc: { ...parsedDoc, bodyHtml },
      selectedElement: null,
      hoveredBlock: null,
      addMenuTarget: null,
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
      isDirty: false,
      iframeRevision: state.iframeRevision + 1,
    })),

  setMode: (mode) => {
    set({
      mode,
      selectedElement: null,
      hoveredBlock: null,
      addMenuTarget: null,
    });
    get().bridgeSend?.({ type: 'VHE_SET_MODE', mode });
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
    const targetBlockId = options?.targetBlockId ?? null;
    const fromToolbar = options?.fromToolbar ?? false;
    if (state.mode !== 'edit') {
      state.setMode('edit');
    }
    state.setAddMenuTarget(null);
    state.bridgeSend?.({
      type: 'VHE_INSERT_BLOCK',
      targetBlockId,
      blockKind: kind,
      fromToolbar,
    });
    state.focusIframe?.();
  },
}));
