import React, { useEffect, useMemo, useRef } from 'react';
import { toast } from 'sonner';
import { buildIframeSrcDoc } from '@/services/srcdocBuilder';
import {
  connectIframeBridge,
  createSessionToken,
} from '@/services/iframeMessaging';
import { useEditorStore } from '@/store/editorStore';
import { useHistoryStore } from '@/store/historyStore';

interface ExportWaiter {
  resolve: (cleanBodyHtml: string) => void;
  reject: (err: Error) => void;
}

const pendingExportWaiters = new Map<string, ExportWaiter>();

export function requestCleanBodyFromIframe(
  sendToIframe: (msg: { type: 'VHE_REQUEST_EXPORT'; requestId: string }) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const requestId = `exp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const timeout = window.setTimeout(() => {
      pendingExportWaiters.delete(requestId);
      reject(new Error('Timed out waiting for document serialization.'));
    }, 6000);

    pendingExportWaiters.set(requestId, {
      resolve: (html) => {
        window.clearTimeout(timeout);
        resolve(html);
      },
      reject: (err) => {
        window.clearTimeout(timeout);
        reject(err);
      },
    });

    sendToIframe({ type: 'VHE_REQUEST_EXPORT', requestId });
  });
}

interface IframeWrapperProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
  onShortcutUndo: () => void;
  onShortcutRedo: () => void;
}

export const IframeWrapper: React.FC<IframeWrapperProps> = ({
  iframeRef,
  onShortcutUndo,
  onShortcutRedo,
}) => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const iframeRevision = useEditorStore((s) => s.iframeRevision);
  const mode = useEditorStore((s) => s.mode);
  const setStats = useEditorStore((s) => s.setStats);
  const setSelectedElement = useEditorStore((s) => s.setSelectedElement);
  const setHoveredBlock = useEditorStore((s) => s.setHoveredBlock);
  const setAddMenuTarget = useEditorStore((s) => s.setAddMenuTarget);
  const setInsertAnchorBlockId = useEditorStore((s) => s.setInsertAnchorBlockId);
  const setBridgeSend = useEditorStore((s) => s.setBridgeSend);
  const setFocusIframe = useEditorStore((s) => s.setFocusIframe);
  const setDirty = useEditorStore((s) => s.setDirty);
  const setExportDialogOpen = useEditorStore((s) => s.setExportDialogOpen);
  const syncCurrentLessonToBrowserData = useEditorStore(
    (s) => s.syncCurrentLessonToBrowserData,
  );

  const initHistory = useHistoryStore((s) => s.initHistory);
  const pushSnapshot = useHistoryStore((s) => s.pushSnapshot);

  const undoRef = useRef(onShortcutUndo);
  const redoRef = useRef(onShortcutRedo);
  undoRef.current = onShortcutUndo;
  redoRef.current = onShortcutRedo;

  const sessionToken = useMemo(() => {
    void iframeRevision;
    return createSessionToken();
  }, [iframeRevision]);

  const srcDoc = useMemo(() => {
    if (!parsedDoc) return '';
    return buildIframeSrcDoc(parsedDoc, sessionToken, mode);
    // Intentionally rebuild srcDoc only when document/revision changes, not on mode toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsedDoc, sessionToken]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || !parsedDoc) return;

    const connection = connectIframeBridge(iframe, sessionToken, (msg) => {
      switch (msg.type) {
        case 'VHE_BRIDGE_READY': {
          setStats(msg.stats);
          syncCurrentLessonToBrowserData(msg.initialBodyHtml, msg.stats);
          const historyState = useHistoryStore.getState();
          if (historyState.snapshots.length === 0) {
            initHistory(msg.initialBodyHtml);
          }
          break;
        }
        case 'VHE_BLOCK_HOVER': {
          setHoveredBlock(msg.block);
          break;
        }
        case 'VHE_OPEN_ADD_MENU': {
          setInsertAnchorBlockId(msg.blockId);
          setAddMenuTarget({
            blockId: msg.blockId,
            tagName: msg.tagName,
            buttonRect: msg.buttonRect,
            openedAt: Date.now(),
          });
          break;
        }
        case 'VHE_SELECTION_CHANGE': {
          setSelectedElement(msg.selected);
          setHoveredBlock(msg.hoveredBlock);
          setAddMenuTarget(null);
          setInsertAnchorBlockId(null);
          break;
        }
        case 'VHE_TEXT_SELECTION_UPDATE': {
          const current = useEditorStore.getState().selectedElement;
          if (current && current.kind === 'text') {
            setSelectedElement({
              ...current,
              selectionRect: msg.selectionRect,
              hasTextSelection: msg.hasTextSelection,
              formats: msg.formats,
            });
          }
          break;
        }
        case 'VHE_RECTS_SYNC': {
          const state = useEditorStore.getState();
          if (msg.hoveredBlock !== undefined) {
            state.setHoveredBlock(msg.hoveredBlock);
          }
          if (state.selectedElement) {
            if (state.selectedElement.kind === 'text') {
              state.setSelectedElement({
                ...state.selectedElement,
                rect: msg.selectedRect ?? state.selectedElement.rect,
                selectionRect: msg.selectionRect,
              });
            } else if (msg.selectedRect) {
              state.setSelectedElement({
                ...state.selectedElement,
                rect: msg.selectedRect,
              });
            }
          }
          break;
        }
        case 'VHE_DOCUMENT_COMMIT': {
          setStats(msg.stats);
          pushSnapshot(msg.bodyHtml);
          syncCurrentLessonToBrowserData(msg.bodyHtml, msg.stats);
          setDirty(true);
          break;
        }
        case 'VHE_EXPORT_RESPONSE': {
          const waiter = pendingExportWaiters.get(msg.requestId);
          if (waiter) {
            pendingExportWaiters.delete(msg.requestId);
            waiter.resolve(msg.cleanBodyHtml);
          }
          break;
        }
        case 'VHE_SHORTCUT': {
          if (msg.shortcut === 'undo') undoRef.current();
          else if (msg.shortcut === 'redo') redoRef.current();
          else if (msg.shortcut === 'export') setExportDialogOpen(true);
          break;
        }
        case 'VHE_OPEN_MATH_EDIT': {
          useEditorStore.getState().openMathEditorForNode({
            mathId: msg.mathId,
            latex: msg.latex,
            displayMode: msg.displayMode,
          });
          break;
        }
        case 'VHE_ERROR': {
          toast.error(msg.message);
          break;
        }
      }
    });

    setBridgeSend(connection.send);
    setFocusIframe(() => iframeRef.current?.focus());
    return () => {
      connection.destroy();
      setBridgeSend(null);
      setFocusIframe(null);
    };
  }, [
    iframeRef,
    parsedDoc,
    sessionToken,
    initHistory,
    pushSnapshot,
    setBridgeSend,
    setFocusIframe,
    setDirty,
    setExportDialogOpen,
    setAddMenuTarget,
    setInsertAnchorBlockId,
    setHoveredBlock,
    setSelectedElement,
    setStats,
    syncCurrentLessonToBrowserData,
  ]);

  if (!parsedDoc) return null;

  return (
    <iframe
      ref={iframeRef}
      key={sessionToken}
      title={parsedDoc.title || 'Document editor canvas'}
      sandbox="allow-scripts"
      srcDoc={srcDoc}
      className="block h-full w-full border-0 bg-white"
    />
  );
};
