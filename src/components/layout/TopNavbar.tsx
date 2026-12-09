import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useEditorStore } from '@/store/editorStore';

export const TopNavbar: React.FC = () => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const filename = useEditorStore((s) => s.filename);
  const isDirty = useEditorStore((s) => s.isDirty);
  const theme = useEditorStore((s) => s.theme);
  const toggleTheme = useEditorStore((s) => s.toggleTheme);
  const setActiveSection = useEditorStore((s) => s.setActiveSection);

  return (
    <header
      role="banner"
      className="fx-glass fx-wco-header sticky top-0 z-30 flex shrink-0 items-center justify-between gap-2 px-2.5 sm:gap-3 sm:px-5"
    >
      {/* Element 1: Logo + App Name */}
      <button
        type="button"
        onClick={() => setActiveSection('editor')}
        className="flex min-w-0 items-center gap-2.5 text-left focus:outline-none"
      >
        <BrandLogo size="sm" />
        <h1 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
          FutureX Teachers Hub
        </h1>
      </button>

      {/* Element 2: File Name */}
      <div className="flex min-w-0 flex-1 justify-center">
        {parsedDoc && (
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#0066FF]/25 bg-[#0066FF]/10 px-3 py-1 text-xs font-medium text-[#0066FF] dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]">
            <span className="max-w-[115px] truncate sm:max-w-[200px] md:max-w-[260px]">
              {filename}
            </span>
            {isDirty && (
              <span
                title="Unsaved edits"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500"
              />
            )}
          </span>
        )}
      </div>

      {/* Element 3: Dark/Light Mode button */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="h-9 w-9 shrink-0 rounded-xl"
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
    </header>
  );
};
