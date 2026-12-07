import { create } from 'zustand';
import type {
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
  sendToIframe: (msg: ParentCommand) => void;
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

  sendToIframe: (msg) => {
    get().bridgeSend?.(msg);
  },
}));
