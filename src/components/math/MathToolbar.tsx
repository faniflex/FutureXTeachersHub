import React, { useState } from 'react';
import { Grid3X3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import {
  buildMatrixTemplate,
  MATH_TOOL_CATEGORIES,
  type MathCategoryId,
  type MatrixBracketStyle,
} from './MathTemplateInserter';

interface MathToolbarProps {
  onInsertTemplate: (template: string) => void;
}

export const MathToolbar: React.FC<MathToolbarProps> = ({
  onInsertTemplate,
}) => {
  const [activeCategory, setActiveCategory] = useState<MathCategoryId>('basic');
  const [showCustomMatrix, setShowCustomMatrix] = useState(false);
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(3);
  const [matrixStyle, setMatrixStyle] = useState<MatrixBracketStyle>('pmatrix');

  const currentCategory =
    MATH_TOOL_CATEGORIES.find((c) => c.id === activeCategory) ??
    MATH_TOOL_CATEGORIES[0];

  return (
    <div className="space-y-2.5 rounded-xl border bg-card p-3 shadow-sm">
      {/* Category Selector Pills */}
      <div
        role="tablist"
        aria-label="Math symbol categories"
        className="flex flex-wrap gap-1"
      >
        {MATH_TOOL_CATEGORIES.map((cat) => {
          const active = cat.id === activeCategory;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveCategory(cat.id)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors',
                active
                  ? 'bg-[#0066FF] text-white shadow-sm'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Tool Buttons for Selected Category */}
      <div
        role="toolbar"
        aria-label={`${currentCategory.label} tools`}
        className="flex flex-wrap items-center gap-1.5 pt-0.5"
      >
        {currentCategory.items.map((item) => (
          <button
            key={item.id}
            type="button"
            title={item.title}
            aria-label={item.title}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onInsertTemplate(item.template)}
            className="flex min-w-[40px] items-center justify-center rounded-lg border border-border/80 bg-muted/30 px-2.5 py-1.5 text-sm font-semibold text-foreground transition-all hover:border-[#0066FF] hover:bg-[#0066FF]/10 hover:text-[#0066FF] active:scale-95 dark:hover:text-[#38BDF8]"
          >
            {item.label}
          </button>
        ))}

        {activeCategory === 'matrices' && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setShowCustomMatrix((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
              showCustomMatrix
                ? 'border-[#0066FF] bg-[#0066FF]/10 text-[#0066FF] dark:text-[#38BDF8]'
                : 'border-border/80 bg-muted/30 text-foreground hover:border-[#0066FF]',
            )}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            Custom matrix
          </button>
        )}
      </div>

      {/* Custom Matrix Builder */}
      {activeCategory === 'matrices' && showCustomMatrix && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-2.5 text-xs">
          <label className="flex items-center gap-1.5 font-medium">
            <span>Rows</span>
            <input
              type="number"
              min={1}
              max={6}
              value={rows}
              onChange={(e) =>
                setRows(Math.min(6, Math.max(1, Number(e.target.value) || 1)))
              }
              className="h-7 w-14 rounded-md border bg-card px-2 text-center font-mono text-xs"
            />
          </label>
          <span aria-hidden="true" className="text-muted-foreground">
            ×
          </span>
          <label className="flex items-center gap-1.5 font-medium">
            <span>Cols</span>
            <input
              type="number"
              min={1}
              max={6}
              value={cols}
              onChange={(e) =>
                setCols(Math.min(6, Math.max(1, Number(e.target.value) || 1)))
              }
              className="h-7 w-14 rounded-md border bg-card px-2 text-center font-mono text-xs"
            />
          </label>

          <select
            aria-label="Matrix brackets"
            value={matrixStyle}
            onChange={(e) =>
              setMatrixStyle(e.target.value as MatrixBracketStyle)
            }
            className="h-7 rounded-md border bg-card px-2 text-xs"
          >
            <option value="pmatrix">( ) Parentheses</option>
            <option value="bmatrix">[ ] Brackets</option>
            <option value="vmatrix">| | Determinant</option>
          </select>

          <Button
            type="button"
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={() => {
              onInsertTemplate(buildMatrixTemplate(rows, cols, matrixStyle));
              setShowCustomMatrix(false);
            }}
          >
            Insert {rows}×{cols}
          </Button>
        </div>
      )}
    </div>
  );
};
