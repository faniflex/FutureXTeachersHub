import type {
  ActiveFormatState,
  BlockKind,
  DocumentStats,
  EditorMode,
  HoveredBlock,
  ImageAlignment,
  InlineFormatCommand,
  MathPlacementMode,
  MediaKind,
  Rect,
  SelectedElement,
} from './editor';

export type ParentToIframeMessage =
  | {
      type: 'VHE_SET_MODE';
      token: string;
      mode: EditorMode;
    }
  | {
      type: 'VHE_APPLY_FORMAT';
      token: string;
      command: InlineFormatCommand;
      href?: string;
    }
  | {
      type: 'VHE_INSERT_BLOCK';
      token: string;
      targetBlockId: string | null;
      blockKind: BlockKind;
      fromToolbar?: boolean;
    }
  | {
      type: 'VHE_INSERT_HTML_BLOCK';
      token: string;
      targetBlockId: string | null;
      html: string;
      fromToolbar?: boolean;
    }
  | {
      type: 'VHE_INSERT_MATH';
      token: string;
      placement: MathPlacementMode;
      latex: string;
      svgHtml: string;
      displayMode: 'inline' | 'display';
      html: string;
      targetBlockId?: string | null;
      targetMathId?: string | null;
    }
  | {
      type: 'VHE_INSERT_MEDIA';
      token: string;
      targetBlockId: string | null;
      mediaKind: MediaKind;
      dataUrl: string;
      filename: string;
    }
  | {
      type: 'VHE_REPLACE_MEDIA';
      token: string;
      mediaId: string;
      mediaKind: MediaKind;
      dataUrl: string;
      filename: string;
    }
  | {
      type: 'VHE_UPDATE_IMAGE';
      token: string;
      mediaId: string;
      patch: {
        widthPx?: number;
        widthPercent?: number | null;
        align?: ImageAlignment;
        caption?: string;
        alt?: string;
      };
    }
  | {
      type: 'VHE_DELETE_MEDIA';
      token: string;
      mediaId: string;
    }
  | {
      type: 'VHE_RESTORE_BODY';
      token: string;
      bodyHtml: string;
    }
  | {
      type: 'VHE_FINISH_EDITING';
      token: string;
    }
  | {
      type: 'VHE_CLEAR_SELECTION';
      token: string;
    }
  | {
      type: 'VHE_CLEAR_INSERT_ANCHOR';
      token: string;
    }
  | {
      type: 'VHE_REQUEST_EXPORT';
      token: string;
      requestId: string;
    }
  | {
      type: 'VHE_PING_RECTS';
      token: string;
    };

export type IframeToParentMessage =
  | {
      type: 'VHE_BRIDGE_READY';
      token: string;
      stats: DocumentStats;
      initialBodyHtml: string;
    }
  | {
      type: 'VHE_BLOCK_HOVER';
      token: string;
      block: HoveredBlock | null;
    }
  | {
      type: 'VHE_OPEN_ADD_MENU';
      token: string;
      blockId: string;
      tagName: string;
      buttonRect: Rect;
    }
  | {
      type: 'VHE_SELECTION_CHANGE';
      token: string;
      selected: SelectedElement | null;
      hoveredBlock: HoveredBlock | null;
    }
  | {
      type: 'VHE_TEXT_SELECTION_UPDATE';
      token: string;
      selectionRect: Rect | null;
      hasTextSelection: boolean;
      formats: ActiveFormatState;
    }
  | {
      type: 'VHE_RECTS_SYNC';
      token: string;
      selectedRect: Rect | null;
      selectionRect: Rect | null;
      hoveredBlock: HoveredBlock | null;
    }
  | {
      type: 'VHE_DOCUMENT_COMMIT';
      token: string;
      bodyHtml: string;
      stats: DocumentStats;
      reason: 'text' | 'media' | 'format';
    }
  | {
      type: 'VHE_EXPORT_RESPONSE';
      token: string;
      requestId: string;
      cleanBodyHtml: string;
    }
  | {
      type: 'VHE_SHORTCUT';
      token: string;
      shortcut: 'undo' | 'redo' | 'export';
    }
  | {
      type: 'VHE_OPEN_MATH_EDIT';
      token: string;
      mathId: string;
      latex: string;
      displayMode: 'inline' | 'display';
    }
  | {
      type: 'VHE_ERROR';
      token: string;
      message: string;
    };

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

export type ParentCommand = DistributiveOmit<ParentToIframeMessage, 'token'>;

export function isValidIframeMessage(
  data: unknown,
  expectedToken: string,
): data is IframeToParentMessage {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  if (candidate.token !== expectedToken) return false;
  if (typeof candidate.type !== 'string') return false;
  return candidate.type.startsWith('VHE_');
}
