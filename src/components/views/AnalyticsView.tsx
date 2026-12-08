import React from 'react';
import {
  BarChart3,
  BookOpenText,
  Clock,
  FilePlus2,
  Heading2,
  Image,
  Music,
  Pilcrow,
  Sigma,
  Table2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDocument } from '@/hooks/useDocument';
import { useEditorStore } from '@/store/editorStore';

export const AnalyticsView: React.FC = () => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const filename = useEditorStore((s) => s.filename);
  const stats = useEditorStore((s) => s.stats);
  const setActiveSection = useEditorStore((s) => s.setActiveSection);
  const { createBlankLesson } = useDocument();

  const cards = [
    {
      label: 'Headings Count',
      value: stats?.headingCount ?? 0,
      sub: 'Structural section hierarchy',
      icon: Heading2,
    },
    {
      label: 'Paragraph Count',
      value: stats?.paragraphCount ?? 0,
      sub: 'Body explanatory blocks',
      icon: Pilcrow,
    },
    {
      label: 'Images Count',
      value: stats?.imageCount ?? 0,
      sub: 'Diagrams & visual figures',
      icon: Image,
    },
    {
      label: 'Tables Count',
      value: stats?.tableCount ?? 0,
      sub: 'Structured data & rubrics',
      icon: Table2,
    },
    {
      label: 'Equations Count',
      value: stats?.mathCount ?? 0,
      sub: 'Protected MathJax formulas',
      icon: Sigma,
    },
    {
      label: 'Reading Time',
      value: `${stats?.readingTimeMinutes ?? 0} min`,
      sub: 'Estimated student read time',
      icon: Clock,
    },
    {
      label: 'Word Count',
      value: stats?.wordCount ?? 0,
      sub: 'Total readable lesson words',
      icon: BookOpenText,
    },
    {
      label: 'Audio Clips',
      value: stats?.audioCount ?? 0,
      sub: 'Embedded voice explanations',
      icon: Music,
    },
  ];

  return (
    <div className="h-full overflow-y-auto p-4 pb-24 sm:p-6 lg:p-8 animate-fx-fade-up">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0066FF] dark:text-[#38BDF8]">
              <BarChart3 className="h-3.5 w-3.5" />
              Document Analytics
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              {parsedDoc ? parsedDoc.title : 'Lesson Content Insights'}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {parsedDoc
                ? `Live structural breakdown for ${filename}`
                : 'Open a lesson to view live structural metrics, reading time, and equation density.'}
            </p>
          </div>
          {parsedDoc ? (
            <Button onClick={() => setActiveSection('editor')}>
              Back to Note Editor
            </Button>
          ) : (
            <Button onClick={createBlankLesson}>
              <FilePlus2 className="h-4 w-4" />
              Create Blank Lesson
            </Button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(({ label, value, sub, icon: Icon }) => (
            <div key={label} className="fx-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  {label}
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0066FF]/10 text-[#0066FF] dark:bg-[#13243B] dark:text-[#38BDF8]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-bold tracking-tight text-foreground">
                {value}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
