import React from 'react';
import {
  AlertTriangle,
  Download,
  FileCheck2,
  FilePlus2,
  FolderKanban,
  ImagePlus,
  Music2,
  Sigma,
} from 'lucide-react';
import { useMediaPicker } from '@/components/media/MediaUploader';
import { Button } from '@/components/ui/button';
import { useDocument } from '@/hooks/useDocument';
import { useEditorStore } from '@/store/editorStore';

export const LibraryView: React.FC = () => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const filename = useEditorStore((s) => s.filename);
  const stats = useEditorStore((s) => s.stats);
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const setExportDialogOpen = useEditorStore((s) => s.setExportDialogOpen);
  const setActiveSection = useEditorStore((s) => s.setActiveSection);

  const { openMediaPicker, openHtmlPicker } = useMediaPicker();
  const { createBlankLesson } = useDocument();

  const targetBlockId =
    selectedElement?.kind === 'text' ? selectedElement.blockId : null;

  return (
    <div className="h-full overflow-y-auto p-4 pb-24 sm:p-6 lg:p-8 animate-fx-fade-up">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0066FF] dark:text-[#38BDF8]">
              <FolderKanban className="h-3.5 w-3.5" />
              Resource Library & Publishing
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              Media Manager & Classroom Publishing Tools
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Embed Base64 images and voice narrations directly into your lesson
              and export self-contained offline HTML packages.
            </p>
          </div>
          {parsedDoc ? (
            <Button onClick={() => setExportDialogOpen(true)}>
              <Download className="h-4 w-4" />
              Publish Standalone HTML
            </Button>
          ) : (
            <Button onClick={openHtmlPicker}>Open HTML Lesson</Button>
          )}
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {/* Media Manager Card */}
          <section className="fx-card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">
                Embedded Media Manager
              </h3>
              <span className="rounded-full bg-[#0066FF]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0066FF] dark:text-[#38BDF8]">
                Base64 Self-Contained
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              All uploaded diagrams, photos, and teacher voice notes are encoded
              locally as Base64 Data URLs so exported lessons work on any student
              tablet or LMS without broken links.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border bg-muted/35 p-4">
                <div className="text-xs text-muted-foreground">
                  Embedded Images
                </div>
                <div className="mt-1 text-2xl font-bold text-foreground">
                  {stats?.imageCount ?? 0}
                </div>
              </div>
              <div className="rounded-2xl border bg-muted/35 p-4">
                <div className="text-xs text-muted-foreground">
                  Audio Recordings
                </div>
                <div className="mt-1 text-2xl font-bold text-foreground">
                  {stats?.audioCount ?? 0}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button
                variant="outline"
                disabled={!parsedDoc}
                onClick={() => {
                  setActiveSection('editor');
                  openMediaPicker({ kind: 'image', targetBlockId });
                }}
              >
                <ImagePlus className="h-4 w-4" />
                Add Image
              </Button>
              <Button
                variant="outline"
                disabled={!parsedDoc}
                onClick={() => {
                  setActiveSection('editor');
                  openMediaPicker({ kind: 'audio', targetBlockId });
                }}
              >
                <Music2 className="h-4 w-4" />
                Add Audio
              </Button>
            </div>
          </section>

          {/* Publishing Tools Card */}
          <section className="fx-card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">
                Publishing Tools
              </h3>
              <FileCheck2 className="h-5 w-5 text-[#0066FF] dark:text-[#38BDF8]" />
            </div>

            {!parsedDoc ? (
              <div className="rounded-2xl border border-dashed p-5 text-center">
                <p className="text-sm font-semibold text-foreground">
                  No active lesson loaded
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Open an HTML note or create a blank lesson to configure export
                  and offline MathJax bundling.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={createBlankLesson}
                  className="mt-3"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Create Blank Lesson
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-2xl border bg-muted/35 p-3.5 text-xs">
                  <div className="font-semibold text-foreground">
                    Active Package: {filename}
                  </div>
                  <div className="mt-1 text-muted-foreground">
                    Original CSS, layout structure, tables ({stats?.tableCount ?? 0}
                    ), and MathJax equations are preserved automatically.
                  </div>
                </div>

                {parsedDoc.hasMathJax && (
                  <div className="flex items-center gap-2.5 rounded-2xl border border-[#0066FF]/25 bg-[#0066FF]/5 p-3 text-xs">
                    <Sigma className="h-4 w-4 shrink-0 text-[#0066FF] dark:text-[#38BDF8]" />
                    <span className="text-foreground">
                      Offline MathJax SVG bundler available in the Export dialog.
                    </span>
                  </div>
                )}

                {stats && stats.externalAssetUrls.length > 0 && (
                  <div className="flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {stats.externalAssetUrls.length} relative asset path(s)
                      detected. Replace with embedded Base64 media for portable
                      offline sharing.
                    </span>
                  </div>
                )}

                <Button
                  className="w-full"
                  onClick={() => setExportDialogOpen(true)}
                >
                  <Download className="h-4 w-4" />
                  Open Export & Publish Dialog
                </Button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
