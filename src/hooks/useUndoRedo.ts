import { useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { useEditorStore } from '@/store/editorStore';
import { useHistoryStore } from '@/store/historyStore';

export function useUndoRedo() {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const sendToIframe = useEditorStore((s) => s.sendToIframe);
  const setSelectedElement = useEditorStore((s) => s.setSelectedElement);
  const setDirty = useEditorStore((s) => s.setDirty);

  const index = useHistoryStore((s) => s.index);
  const snapshotsLength = useHistoryStore((s) => s.snapshots.length);
  const undoHistory = useHistoryStore((s) => s.undo);
  const redoHistory = useHistoryStore((s) => s.redo);

  const canUndo = Boolean(parsedDoc) && index > 0;
  const canRedo = Boolean(parsedDoc) && index >= 0 && index < snapshotsLength - 1;

  const undo = useCallback(() => {
    const html = undoHistory();
    if (html === null) return;
    setSelectedElement(null);
    sendToIframe({ type: 'VHE_RESTORE_BODY', bodyHtml: html });
    setDirty(useHistoryStore.getState().index > 0);
    toast.info('Undid last change');
  }, [undoHistory, setSelectedElement, sendToIframe, setDirty]);

  const redo = useCallback(() => {
    const html = redoHistory();
    if (html === null) return;
    setSelectedElement(null);
    sendToIframe({ type: 'VHE_RESTORE_BODY', bodyHtml: html });
    setDirty(true);
    toast.info('Redid change');
  }, [redoHistory, setSelectedElement, sendToIframe, setDirty]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!parsedDoc) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) {
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      if (!e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      } else if (
        e.key.toLowerCase() === 'y' ||
        (e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [parsedDoc, undo, redo]);

  return { canUndo, canRedo, undo, redo };
}
