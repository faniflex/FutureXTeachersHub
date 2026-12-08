import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  FileText,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useDocument } from '@/hooks/useDocument';
import { getRecentLessonByFilename } from '@/services/recentBrowserStorage';
import { useEditorStore } from '@/store/editorStore';
import { toast } from 'sonner';

export const TopNavbar: React.FC = () => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const filename = useEditorStore((s) => s.filename);
  const isDirty = useEditorStore((s) => s.isDirty);
  const theme = useEditorStore((s) => s.theme);
  const toggleTheme = useEditorStore((s) => s.toggleTheme);
  const teacherName = useEditorStore((s) => s.teacherName);
  const teacherRole = useEditorStore((s) => s.teacherRole);
  const searchQuery = useEditorStore((s) => s.searchQuery);
  const setSearchQuery = useEditorStore((s) => s.setSearchQuery);
  const recentDocuments = useEditorStore((s) => s.recentDocuments);
  const setActiveSection = useEditorStore((s) => s.setActiveSection);
  const setMobileNavOpen = useEditorStore((s) => s.setMobileNavOpen);

  const { importHtmlText } = useDocument();
  const [searchFocused, setSearchFocused] = useState(false);

  const initials = useMemo(() => {
    return teacherName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');
  }, [teacherName]);

  const matchingRecents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return recentDocuments
      .filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.filename.toLowerCase().includes(q),
      )
      .slice(0, 5);
  }, [recentDocuments, searchQuery]);

  const showSearchResults =
    searchFocused && searchQuery.trim().length > 0 && matchingRecents.length > 0;

  const openFromRecent = async (targetFilename: string) => {
    const stored = await getRecentLessonByFilename(targetFilename);
    if (stored?.html) {
      importHtmlText(stored.html, stored.filename);
    } else {
      toast.info('Re-open this file from disk to reload its full HTML.');
    }
    setSearchQuery('');
  };

  return (
    <header
      role="banner"
      className="fx-glass fx-wco-header sticky top-0 z-30 flex shrink-0 items-center justify-between gap-2 px-3 sm:px-5"
    >
      {/* Left: Mobile drawer trigger + Logo + Workspace Title */}
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
          className="md:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <button
          type="button"
          onClick={() => setActiveSection('dashboard')}
          className="flex min-w-0 items-center gap-2.5 text-left md:hidden"
        >
          <BrandLogo size="sm" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
              FutureX Teachers Hub
            </h1>
            {parsedDoc && (
              <span className="hidden items-center gap-1.5 rounded-full border border-[#0066FF]/25 bg-[#0066FF]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#0066FF] dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8] lg:inline-flex">
                <span className="max-w-[140px] truncate">{filename}</span>
                {isDirty && (
                  <span
                    title="Unsaved edits"
                    className="h-1.5 w-1.5 rounded-full bg-amber-500"
                  />
                )}
              </span>
            )}
          </div>
          <p className="hidden truncate text-[11px] text-muted-foreground sm:block">
            Empowering Educators. Shaping the Future.
          </p>
        </div>
      </div>

      {/* Center: Recent Lessons Browser Data Search Bar */}
      <div className="relative hidden max-w-md flex-1 lg:block">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search recent lessons saved in browser…"
            aria-label="Search workspace"
            className="h-9 w-full rounded-xl border border-border/80 bg-muted/40 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground transition-all focus:border-[#0066FF] focus:bg-card focus:outline-none focus:ring-2 focus:ring-[#0066FF]/20"
          />
        </div>

        {showSearchResults && (
          <div className="fx-glass absolute left-0 right-0 top-11 z-50 rounded-2xl p-2 shadow-2xl animate-fx-fade-up">
            <div className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Clock className="h-3 w-3" />
              Recent Browser Lessons
            </div>
            {matchingRecents.map((item) => (
              <button
                key={item.id}
                type="button"
                onMouseDown={() => void openFromRecent(item.filename)}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-accent"
              >
                <FileText className="h-4 w-4 shrink-0 text-[#0066FF] dark:text-[#38BDF8]" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-foreground">
                    {item.title}
                  </div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {item.filename}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right: Install App + Theme + Notifications + Profile + Settings */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <InstallAppButton />

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              className="h-9 w-9 rounded-xl"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#38BDF8]" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {theme === 'dark' ? 'Light theme' : 'Dark navy theme'}
          </TooltipContent>
        </Tooltip>

        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Notifications"
              className="relative h-9 w-9 rounded-xl"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#0066FF] ring-2 ring-card" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 rounded-2xl p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">
                Workspace Status
              </span>
              <span className="rounded-full bg-[#0066FF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0066FF] dark:text-[#38BDF8]">
                Offline Ready
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-start gap-2 rounded-xl bg-muted/50 p-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <div>
                  <p className="font-medium text-foreground">
                    MathJax Atomic Protection Active
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Inline and display LaTeX equations stay locked during text edits.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-xl bg-muted/50 p-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#0066FF]" />
                <div>
                  <p className="font-medium text-foreground">
                    Browser Data Persistence Enabled
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Opened lessons and edits are saved locally in your browser storage.
                  </p>
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* User profile */}
        <button
          type="button"
          onClick={() => setActiveSection('settings')}
          title={`${teacherName} — ${teacherRole}`}
          className="hidden items-center gap-2 rounded-xl border border-border/70 bg-card/70 px-2 py-1 text-left transition-colors hover:border-[#0066FF]/40 hover:bg-accent/60 sm:flex"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#0066FF] to-[#38BDF8] text-[11px] font-bold text-white shadow-sm">
            {initials || 'FX'}
          </div>
          <div className="hidden min-w-0 xl:block">
            <div className="max-w-[110px] truncate text-xs font-semibold leading-tight text-foreground">
              {teacherName}
            </div>
            <div className="max-w-[110px] truncate text-[10px] text-muted-foreground">
              {teacherRole}
            </div>
          </div>
        </button>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setActiveSection('settings')}
              aria-label="Settings"
              className="h-9 w-9 rounded-xl"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Platform & document settings</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
};
