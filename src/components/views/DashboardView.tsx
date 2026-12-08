import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Clock,
  Download,
  FileEdit,
  FilePlus2,
  FileUp,
  FolderKanban,
  FolderOpen,
  Sigma,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { useMediaPicker } from '@/components/media/MediaUploader';
import { Button } from '@/components/ui/button';
import { useDocument } from '@/hooks/useDocument';
import { getRecentLessonByFilename } from '@/services/recentBrowserStorage';
import { useEditorStore } from '@/store/editorStore';

function formatRelativeDate(iso: string): string {
  try {
    const date = new Date(iso);
    const diffMs = Date.now() - date.getTime();
    const mins = Math.floor(diffMs / 60_000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  } catch {
    return '';
  }
}

export const DashboardView: React.FC = () => {
  const teacherName = useEditorStore((s) => s.teacherName);
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const filename = useEditorStore((s) => s.filename);
  const stats = useEditorStore((s) => s.stats);
  const recentDocuments = useEditorStore((s) => s.recentDocuments);
  const setActiveSection = useEditorStore((s) => s.setActiveSection);
  const setExportDialogOpen = useEditorStore((s) => s.setExportDialogOpen);
  const deleteRecentDocument = useEditorStore((s) => s.deleteRecentDocument);
  const clearRecentDocuments = useEditorStore((s) => s.clearRecentDocuments);

  const { openHtmlPicker } = useMediaPicker();
  const { importHtmlText, createBlankLesson } = useDocument();

  const handleOpenRecent = async (targetFilename: string) => {
    const stored = await getRecentLessonByFilename(targetFilename);
    if (stored?.html) {
      importHtmlText(stored.html, stored.filename);
    } else {
      toast.info(
        'File metadata found, but full HTML was not cached. Please open the file from your device.',
      );
      openHtmlPicker();
    }
  };

  const quickActions = [
    {
      title: 'Open HTML Lesson',
      desc: 'Import an existing .html or .htm note into the live editor.',
      icon: FileUp,
      action: openHtmlPicker,
      primary: true,
    },
    {
      title: 'Create Blank Lesson',
      desc: 'Start a fresh structured HTML lesson directly in Note Editor.',
      icon: FilePlus2,
      action: createBlankLesson,
    },
    {
      title: 'Resource Library',
      desc: 'Manage embedded Base64 images, audio clips, and export options.',
      icon: FolderKanban,
      action: () => setActiveSection('library'),
    },
    {
      title: 'Document Analytics',
      desc: 'Inspect headings, paragraphs, equations, reading time, and words.',
      icon: BarChart3,
      action: () => setActiveSection('analytics'),
    },
  ];

  return (
    <div className="h-full overflow-y-auto p-4 pb-24 sm:p-6 lg:p-8 animate-fx-fade-up">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Hero Welcome Banner */}
        <section className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#0A2540] via-[#0D325C] to-[#0066FF] p-6 text-white shadow-fx-glow sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#38BDF8]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-[#2D7FF9]/25 blur-3xl"
          />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#38BDF8] ring-1 ring-white/20 backdrop-blur-md">
                <BrandLogo size="sm" className="h-5 w-5 rounded-md" />
                <span>FutureX Teachers Hub · Academic Workspace</span>
              </div>
              <div>
                <p className="text-sm font-medium text-sky-200">Welcome back,</p>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {teacherName}
                </h2>
              </div>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-200">
                Create, edit, organize, and publish interactive HTML learning
                materials, MathJax STEM notes, and digital classroom resources
                with complete structural fidelity.
              </p>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <Button
                  size="lg"
                  onClick={openHtmlPicker}
                  className="bg-white text-[#0A2540] hover:bg-sky-50"
                >
                  <FolderOpen className="h-4 w-4 text-[#0066FF]" />
                  Open HTML Lesson
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() =>
                    parsedDoc ? setActiveSection('editor') : createBlankLesson()
                  }
                  className="border-white/30 bg-white/10 text-white hover:border-white/60 hover:bg-white/20"
                >
                  <FileEdit className="h-4 w-4" />
                  {parsedDoc ? 'Resume Active Lesson' : 'Create Blank Lesson'}
                </Button>
              </div>
            </div>

            {/* Activity Overview Mini Cards */}
            <div className="grid grid-cols-2 gap-3 shrink-0 sm:w-80">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs text-sky-200">
                  <span>Active Lesson</span>
                  <TrendingUp className="h-3.5 w-3.5 text-[#38BDF8]" />
                </div>
                <div className="mt-1.5 truncate text-sm font-bold text-white">
                  {parsedDoc ? parsedDoc.title : 'Ready to Start'}
                </div>
                <div className="mt-0.5 truncate text-[11px] text-slate-300">
                  {parsedDoc ? filename : 'No file loaded'}
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs text-sky-200">
                  <span>Equations</span>
                  <Sigma className="h-3.5 w-3.5 text-[#38BDF8]" />
                </div>
                <div className="mt-1.5 text-xl font-bold text-white">
                  {stats?.mathCount ?? 0}
                </div>
                <div className="text-[11px] text-slate-300">
                  MathJax protected
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs text-sky-200">
                  <span>Word Count</span>
                  <BookOpen className="h-3.5 w-3.5 text-[#38BDF8]" />
                </div>
                <div className="mt-1.5 text-xl font-bold text-white">
                  {stats?.wordCount ?? 0}
                </div>
                <div className="text-[11px] text-slate-300">
                  {stats?.readingTimeMinutes ?? 0} min read
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs text-sky-200">
                  <span>Browser Data</span>
                  <Clock className="h-3.5 w-3.5 text-[#38BDF8]" />
                </div>
                <div className="mt-1.5 text-xl font-bold text-white">
                  {recentDocuments.length}
                </div>
                <div className="text-[11px] text-slate-300">
                  Saved lessons
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Quick Actions
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {quickActions.map(({ title, desc, icon: Icon, action, primary }) => (
              <button
                key={title}
                type="button"
                onClick={action}
                className="fx-card group flex flex-col justify-between p-5 text-left"
              >
                <div>
                  <div
                    className={
                      primary
                        ? 'mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0066FF] to-[#38BDF8] text-white shadow-fx-glow'
                        : 'mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0066FF]/10 text-[#0066FF] dark:bg-[#13243B] dark:text-[#38BDF8]'
                    }
                  >
                    <Icon className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" />
                  </div>
                  <h4 className="text-sm font-bold text-foreground">{title}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {desc}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0066FF] dark:text-[#38BDF8]">
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Documents (Browser Data) */}
        <section className="fx-card p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Recent Documents (Browser Data)
              </h3>
              <p className="text-xs text-muted-foreground">
                Lessons you opened or edited are automatically stored locally in
                your browser (IndexedDB) for instant resuming.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {recentDocuments.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    void clearRecentDocuments();
                    toast.info('Cleared browser lesson history.');
                  }}
                  className="text-xs text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear History
                </Button>
              )}
              {parsedDoc && (
                <Button size="sm" onClick={() => setExportDialogOpen(true)}>
                  <Download className="h-3.5 w-3.5" />
                  Export Current
                </Button>
              )}
            </div>
          </div>

          {recentDocuments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center">
              <p className="text-sm font-semibold text-foreground">
                No recent lessons in browser storage yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Open any .html / .htm lesson file or create a blank lesson — it
                will appear here automatically whenever you return.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button size="sm" onClick={openHtmlPicker}>
                  <FileUp className="h-3.5 w-3.5" />
                  Open HTML Lesson
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={createBlankLesson}
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Create Blank Lesson
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {recentDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border bg-muted/35 p-4 transition-colors hover:border-[#0066FF]/40 hover:bg-accent/40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-foreground">
                      {doc.title}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-muted-foreground">
                      {doc.filename} · {formatRelativeDate(doc.updatedAt || doc.openedAt)}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                      {typeof doc.wordCount === 'number' && (
                        <span>{doc.wordCount} words</span>
                      )}
                      {typeof doc.mathCount === 'number' && doc.mathCount > 0 && (
                        <span className="text-[#0066FF] dark:text-[#38BDF8]">
                          {doc.mathCount} equations
                        </span>
                      )}
                      {typeof doc.imageCount === 'number' && doc.imageCount > 0 && (
                        <span>{doc.imageCount} images</span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleOpenRecent(doc.filename)}
                    >
                      Open
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove ${doc.filename} from recent`}
                      onClick={() => void deleteRecentDocument(doc.filename)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
