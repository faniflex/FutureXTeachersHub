import React, { useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { useUndoRedo } from '@/hooks/useUndoRedo';
import { AppFooter } from '@/components/layout/AppFooter';
import { TopNavbar } from '@/components/layout/TopNavbar';
import { MobileBottomBar } from '@/components/layout/MobileBottomBar';
import { DocumentCanvas } from './DocumentCanvas';
import { EditorToolbar } from './EditorToolbar';
import { FloatingBlockControls } from './FloatingBlockControls';
import { SelectionToolbar } from './SelectionToolbar';
import { ImageToolbar } from '@/components/media/ImageToolbar';
import { AudioToolbar } from '@/components/media/AudioToolbar';
import { EquationBuilderTab } from '@/components/math/EquationBuilderTab';
import { MathNodeToolbar } from '@/components/math/MathNodeToolbar';
import { SettingsPanel } from '@/components/panels/SettingsPanel';
import { ImportDialog } from '@/components/dialogs/ImportDialog';
import { ExportDialog } from '@/components/dialogs/ExportDialog';
import { MathConverterView } from '@/components/views/MathConverterView';
import { cn } from '@/utils/cn';

export const EditorWorkspace: React.FC = () => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { canUndo, canRedo, undo, redo } = useUndoRedo();

  const isLoading = useEditorStore((s) => s.isLoading);
  const isDirty = useEditorStore((s) => s.isDirty);
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const activeSection = useEditorStore((s) => s.activeSection);
  const isEquationBuilderOpen = useEditorStore((s) => s.isEquationBuilderOpen);
  const setEquationBuilderOpen = useEditorStore((s) => s.setEquationBuilderOpen);
  const setExportDialogOpen = useEditorStore((s) => s.setExportDialogOpen);
  const hydrateRecentDocuments = useEditorStore(
    (s) => s.hydrateRecentDocuments,
  );

  // Hydrate browser-stored recent lessons from IndexedDB on startup
  useEffect(() => {
    void hydrateRecentDocuments();
  }, [hydrateRecentDocuments]);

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

  const isEditorActive = activeSection === 'editor';

  return (
    <div className="flex h-full w-full overflow-hidden bg-background">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopNavbar />

        <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Keep Note Editor mounted so live iframe edits & undo history never reload on tab switch */}
          <div
            className={cn(
              'min-h-0 flex-1 flex-col overflow-hidden',
              isEditorActive ? 'flex' : 'hidden',
            )}
          >
            <EditorToolbar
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

            {isEquationBuilderOpen && parsedDoc && (
              <section
                aria-label="Integrated Math Equation Builder"
                className="z-20 max-h-[calc(100dvh-10.5rem)] shrink-0 overflow-y-auto border-t border-border bg-card/95 px-3 pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] pt-4 shadow-[0_-12px_32px_-12px_rgba(8,20,38,0.28)] backdrop-blur-md sm:px-6 md:max-h-[58vh] md:pb-4 animate-fx-fade-up"
              >
                <div className="mx-auto max-w-5xl">
                  <EquationBuilderTab
                    showCloseButton
                    onClose={() => setEquationBuilderOpen(false)}
                  />
                </div>
              </section>
            )}
          </div>

          {activeSection === 'math' && <MathConverterView />}
        </main>

        <AppFooter />
      </div>

      {/* Floating contextual controls rendered only when Note Editor is active and Equation Builder is closed */}
      {isEditorActive && (
        <>
          {!isEquationBuilderOpen && (
            <>
              <FloatingBlockControls iframeRef={iframeRef} />
              <SelectionToolbar iframeRef={iframeRef} />
              <MathNodeToolbar iframeRef={iframeRef} />
              <ImageToolbar iframeRef={iframeRef} />
              <AudioToolbar iframeRef={iframeRef} />
            </>
          )}
          <MobileBottomBar />
        </>
      )}

      <ImportDialog />
      <ExportDialog />

      {isLoading && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081426]/40 backdrop-blur-sm"
        >
          <div className="fx-glass flex items-center gap-3 rounded-2xl px-5 py-3.5 text-sm font-semibold shadow-2xl">
            <Loader2 className="h-4 w-4 animate-spin text-[#0066FF] dark:text-[#38BDF8]" />
            <span>Processing file…</span>
          </div>
        </div>
      )}
    </div>
  );
};
