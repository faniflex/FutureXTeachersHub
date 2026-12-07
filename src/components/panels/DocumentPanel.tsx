import React from 'react';
import {
  AlertTriangle,
  Code2,
  FileText,
  Image,
  Music,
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
      <div className="p-4 text-xs text-muted-foreground">
        Open an HTML document to inspect its structure, MathJax status, and
        editing options.
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      <div className="space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Document Info
        </div>
        <div className="rounded-xl border bg-muted/30 p-3">
          <div className="flex items-start gap-2.5">
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {parsedDoc.title}
              </p>
              <p className="truncate text-xs text-muted-foreground">{filename}</p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-card px-2.5 py-2 shadow-sm">
              <span className="text-muted-foreground">Headings</span>
              <p className="text-sm font-semibold">{stats?.headingCount ?? 0}</p>
            </div>
            <div className="rounded-lg bg-card px-2.5 py-2 shadow-sm">
              <span className="text-muted-foreground">Paragraphs</span>
              <p className="text-sm font-semibold">
                {stats?.paragraphCount ?? 0}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-card px-2.5 py-2 shadow-sm">
              <Image className="h-3.5 w-3.5 text-primary" />
              <div>
                <span className="text-muted-foreground">Images</span>
                <p className="text-sm font-semibold">{stats?.imageCount ?? 0}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-card px-2.5 py-2 shadow-sm">
              <Music className="h-3.5 w-3.5 text-primary" />
              <div>
                <span className="text-muted-foreground">Audio</span>
                <p className="text-sm font-semibold">{stats?.audioCount ?? 0}</p>
              </div>
            </div>
          </div>

          {stats && stats.tableCount > 0 && (
            <div className="mt-2 flex items-center gap-2 rounded-lg bg-card px-2.5 py-1.5 text-xs text-muted-foreground shadow-sm">
              <Table2 className="h-3.5 w-3.5 text-primary" />
              <span>{stats.tableCount} table(s) preserved</span>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border p-3">
        <div className="flex items-center gap-2">
          <Sigma className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold">MathJax Protection</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {parsedDoc.hasMathJax
            ? `Math equations detected (${stats?.mathCount ?? 0} rendered container(s)). Equations stay locked and atomic during editing.`
            : 'No MathJax scripts detected yet. Standard LaTeX delimiters are still protected automatically.'}
        </p>
      </div>

      {stats && stats.externalAssetUrls.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-950">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>Relative Local Assets Detected</span>
          </div>
          <p className="mt-1 leading-relaxed text-amber-900">
            This file references {stats.externalAssetUrls.length} relative path(s)
            (e.g., <code>{stats.externalAssetUrls[0]}</code>). They are preserved on
            export, or you can replace them with embedded images.
          </p>
        </div>
      )}

      <Separator />

      <div className="space-y-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Editing Options
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border p-3">
          <div className="space-y-0.5">
            <Label
              htmlFor="vhe-switch-scripts"
              className="flex items-center gap-1.5 text-xs font-medium"
            >
              <Code2 className="h-3.5 w-3.5 text-muted-foreground" />
              Run Document Scripts
            </Label>
            <p className="text-[11px] leading-snug text-muted-foreground">
              MathJax always runs. Enable only for trusted notes with custom JS.
            </p>
          </div>
          <Switch
            id="vhe-switch-scripts"
            checked={runScripts}
            onCheckedChange={toggleDocumentScripts}
          />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border p-3">
          <div className="space-y-0.5">
            <Label
              htmlFor="vhe-switch-math"
              className="flex items-center gap-1.5 text-xs font-medium"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Lock Math Expressions
            </Label>
            <p className="text-[11px] leading-snug text-muted-foreground">
              Treats LaTeX and MathJax equations as non-editable blocks.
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
