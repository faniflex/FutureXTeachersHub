import React, { useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { useUndoRedo } from '@/hooks/useUndoRedo';
import { TopNavbar } from '@/components/layout/TopNavbar';
import { MobileBottomBar } from '@/components/layout/MobileBottomBar';
import { DocumentCanvas } from './DocumentCanvas';
import { FloatingBlockControls } from './FloatingBlockControls';
import { SelectionToolbar } from './SelectionToolbar';
import { ImageToolbar } from '@/components/media/ImageToolbar';
import { AudioToolbar } from '@/components/media/AudioToolbar';
import { SettingsPanel } from '@/components/panels/SettingsPanel';
import { ImportDialog } from '@/components/dialogs/ImportDialog';
import { ExportDialog } from '@/components/dialogs/ExportDialog';

export const EditorWorkspace: React.FC = () => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { canUndo, canRedo, undo, redo } = useUndoRedo();

  const isLoading = useEditorStore((s) => s.isLoading);
  const isDirty = useEditorStore((s) => s.isDirty);
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const setExportDialogOpen = useEditorStore((s) => s.setExportDialogOpen);

  // Warn before closing tab if unsaved edits exist
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (parsedDoc && isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [parsedDoc, isDirty]);

  // Global Ctrl/Cmd+S shortcut for Export
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!parsedDoc) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setExportDialogOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [parsedDoc, setExportDialogOpen]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-background">
      <TopNavbar
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
      />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <DocumentCanvas
          iframeRef={iframeRef}
          onUndo={undo}
          onRedo={redo}
        />
        <SettingsPanel />
      </div>

      {/* Floating contextual controls positioned via rAF */}
      <FloatingBlockControls iframeRef={iframeRef} />
      <SelectionToolbar iframeRef={iframeRef} />
      <ImageToolbar iframeRef={iframeRef} />
      <AudioToolbar iframeRef={iframeRef} />

      <MobileBottomBar />

      <ImportDialog />
      <ExportDialog />

      {isLoading && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/25 backdrop-blur-[1px]"
        >
          <div className="flex items-center gap-2.5 rounded-xl border bg-card px-4 py-3 text-sm font-medium shadow-xl">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Processing file…</span>
          </div>
        </div>
      )}
    </div>
  );
};
