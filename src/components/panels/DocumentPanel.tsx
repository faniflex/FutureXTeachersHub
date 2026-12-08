import React from 'react';
import {
  AlertTriangle,
  BookOpenText,
  Clock,
  Code2,
  FileText,
  Heading2,
  Image,
  Music,
  Pilcrow,
  ShieldCheck,
  Sigma,
  Table2,
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { useDocument } from '@/hooks/useDocument';
import { useEditorStore } from '@/store/editorStore';

export const DocumentPanel: React.FC = () => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const filename = useEditorStore((s) => s.filename);
  const stats = useEditorStore((s) => s.stats);
  const runScripts = useEditorStore((s) => s.runScripts);
  const protectMath = useEditorStore((s) => s.protectMath);
  const setProtectMath = useEditorStore((s) => s.setProtectMath);

  const { toggleDocumentScripts } = useDocument();

  if (!parsedDoc) {
    return (
      <div className="p-4 text-xs leading-relaxed text-muted-foreground">
        Open an HTML lesson to inspect live structure analytics, MathJax
        equation protection, and classroom publishing options.
      </div>
    );
  }

  const metricCards = [
    {
      label: 'Headings',
      value: stats?.headingCount ?? 0,
      icon: Heading2,
      accent: 'text-[#0066FF] bg-[#0066FF]/10',
    },
    {
      label: 'Paragraphs',
      value: stats?.paragraphCount ?? 0,
      icon: Pilcrow,
      accent: 'text-[#2D7FF9] bg-[#2D7FF9]/10',
    },
    {
      label: 'Images',
      value: stats?.imageCount ?? 0,
      icon: Image,
      accent: 'text-sky-600 bg-sky-500/10 dark:text-[#38BDF8]',
    },
    {
      label: 'Tables',
      value: stats?.tableCount ?? 0,
      icon: Table2,
      accent: 'text-indigo-600 bg-indigo-500/10 dark:text-indigo-300',
    },
    {
      label: 'Equations',
      value: stats?.mathCount ?? 0,
      icon: Sigma,
      accent: 'text-violet-600 bg-violet-500/10 dark:text-violet-300',
    },
    {
      label: 'Word Count',
      value: stats?.wordCount ?? 0,
      icon: BookOpenText,
      accent: 'text-emerald-600 bg-emerald-500/10 dark:text-emerald-300',
    },
  ];

  return (
    <div className="space-y-4 p-4">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Document Analytics
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#0066FF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0066FF] dark:text-[#38BDF8]">
            <Clock className="h-3 w-3" />
            {stats?.readingTimeMinutes ?? 0} min read
          </span>
        </div>

        <div className="rounded-2xl border bg-gradient-to-br from-[#0066FF]/5 via-card to-[#38BDF8]/5 p-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0066FF]/10 text-[#0066FF] dark:text-[#38BDF8]">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {parsedDoc.title}
              </p>
              <p className="truncate text-xs text-muted-foreground">{filename}</p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {metricCards.map(({ label, value, icon: Icon, accent }) => (
              <div
                key={label}
                className="flex items-center gap-2 rounded-xl border border-border/60 bg-card/90 p-2.5 shadow-sm transition-transform hover:-translate-y-0.5"
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${accent}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-medium text-muted-foreground">
                    {label}
                  </div>
                  <div className="text-sm font-bold leading-tight text-foreground">
                    {value}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-between rounded-xl border border-border/60 bg-card/80 px-2.5 py-2 text-xs">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Music className="h-3.5 w-3.5 text-[#0066FF] dark:text-[#38BDF8]" />
              Audio Clips
            </span>
            <span className="font-semibold text-foreground">
              {stats?.audioCount ?? 0}
            </span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#0066FF]/20 bg-gradient-to-br from-[#0066FF]/10 via-card to-[#38BDF8]/10 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sigma className="h-4 w-4 text-[#0066FF] dark:text-[#38BDF8]" />
            <span className="text-xs font-bold text-foreground">
              MathJax Protection
            </span>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
            Atomic Lock
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {parsedDoc.hasMathJax
            ? `${stats?.mathCount ?? 0} equation(s) detected. Formulas stay locked and uncorrupted during inline edits.`
            : 'No MathJax runtime detected yet. Standard LaTeX delimiters remain automatically protected.'}
        </p>
      </div>

      {stats && stats.externalAssetUrls.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>Relative Local Assets Detected</span>
          </div>
          <p className="mt-1 leading-relaxed opacity-90">
            This lesson references {stats.externalAssetUrls.length} relative
            path(s) (e.g., <code>{stats.externalAssetUrls[0]}</code>). They are
            preserved on export, or you can embed replacements as Base64.
          </p>
        </div>
      )}

      <Separator />

      <div className="space-y-2.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Authoring Controls
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border bg-card/80 p-3">
          <div className="space-y-0.5">
            <Label
              htmlFor="vhe-switch-scripts"
              className="flex items-center gap-1.5 text-xs font-medium"
            >
              <Code2 className="h-3.5 w-3.5 text-[#0066FF] dark:text-[#38BDF8]" />
              Run Document Scripts
            </Label>
            <p className="text-[11px] leading-snug text-muted-foreground">
              MathJax always runs. Enable only for trusted interactive lessons.
            </p>
          </div>
          <Switch
            id="vhe-switch-scripts"
            checked={runScripts}
            onCheckedChange={toggleDocumentScripts}
          />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border bg-card/80 p-3">
          <div className="space-y-0.5">
            <Label
              htmlFor="vhe-switch-math"
              className="flex items-center gap-1.5 text-xs font-medium"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              Lock Math Expressions
            </Label>
            <p className="text-[11px] leading-snug text-muted-foreground">
              Treats LaTeX and MathJax equations as atomic non-editable blocks.
            </p>
          </div>
          <Switch
            id="vhe-switch-math"
            checked={protectMath}
            onCheckedChange={setProtectMath}
          />
        </div>
      </div>
    </div>
  );
};
