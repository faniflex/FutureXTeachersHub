export type EditorMode = 'edit' | 'preview';

export type WorkspaceSection = 'editor' | 'math';

export type ThemeMode = 'light' | 'dark';

export interface RecentDocumentItem {
  id: string;
  title: string;
  filename: string;
  subject: string;
  openedAt: string;
  updatedAt?: string;
  wordCount?: number;
  mathCount?: number;
  imageCount?: number;
  audioCount?: number;
  html?: string;
}

export type BlockKind = 'paragraph' | 'heading' | 'list' | 'quote';

export type MediaKind = 'image' | 'audio';

export type ImageAlignment = 'left' | 'center' | 'right';

export type InlineFormatCommand =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'subscript'
  | 'superscript'
  | 'link'
  | 'unlink';

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

export interface DocumentStats {
  headingCount: number;
  paragraphCount: number;
  imageCount: number;
  audioCount: number;
  tableCount: number;
  hasMathJax: boolean;
  mathCount: number;
  wordCount: number;
  readingTimeMinutes: number;
  externalAssetUrls: string[];
  disabledScriptCount: number;
}

export interface ParsedHtmlDocument {
  doctype: string;
  htmlAttributes: Record<string, string>;
  headHtml: string;
  bodyAttributes: Record<string, string>;
  bodyHtml: string;
  title: string;
  hasMathJax: boolean;
  disabledScriptCount: number;
  externalAssetUrls: string[];
}

export interface ActiveFormatState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  subscript: boolean;
  superscript: boolean;
  link: boolean;
  linkHref: string | null;
}

export interface SelectedTextBlock {
  kind: 'text';
  blockId: string;
  tagName: string;
  rect: Rect;
  selectionRect: Rect | null;
  hasTextSelection: boolean;
  formats: ActiveFormatState;
  isEditing: boolean;
}

export interface SelectedImageElement {
  kind: 'image';
  mediaId: string;
  src: string;
  alt: string;
  widthPx: number;
  naturalWidth: number;
  naturalHeight: number;
  widthPercent: number | null;
  align: ImageAlignment;
  caption: string;
  rect: Rect;
}

export interface SelectedAudioElement {
  kind: 'audio';
  mediaId: string;
  src: string;
  title: string;
  rect: Rect;
}

export type MathPlacementMode = 'cursor' | 'above' | 'below' | 'replace';

export interface PendingMathEdit {
  mathId?: string | null;
  latex: string;
  displayMode: 'inline' | 'display';
}

export interface SelectedMathElement {
  kind: 'math';
  mathId: string;
  latex: string;
  displayMode: 'inline' | 'display';
  rect: Rect;
}

export type SelectedElement =
  | SelectedTextBlock
  | SelectedImageElement
  | SelectedAudioElement
  | SelectedMathElement;

export interface HoveredBlock {
  blockId: string;
  tagName: string;
  rect: Rect;
}

export type ViewportTier = 'desktop' | 'tablet' | 'mobile';

export interface ExportOptions {
  filename: string;
  embedOfflineMathJax: boolean;
}
