import React, { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  CornerDownLeft,
  Replace,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { MathPlacementMode } from '@/types/editor';
import { cn } from '@/utils/cn';

interface InsertEquationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasSelection: boolean;
  isUpdatingExistingMath: boolean;
  onConfirm: (placement: MathPlacementMode) => void;
}

interface PlacementOption {
  value: MathPlacementMode;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PLACEMENT_OPTIONS: PlacementOption[] = [
  {
    value: 'cursor',
    label: 'Insert at current cursor',
    description: 'Inserts the equation directly where your cursor is placed.',
    icon: CornerDownLeft,
  },
  {
    value: 'above',
    label: 'Insert above selected block',
    description: 'Places the equation immediately above the active block.',
    icon: ArrowUpToLine,
  },
  {
    value: 'below',
    label: 'Insert below selected block',
    description: 'Places the equation immediately below the active block.',
    icon: ArrowDownToLine,
  },
  {
    value: 'replace',
    label: 'Replace selected content',
    description: 'Replaces the selected text or existing equation.',
    icon: Replace,
  },
];

export const InsertEquationDialog: React.FC<InsertEquationDialogProps> = ({
  open,
  onOpenChange,
  hasSelection,
  isUpdatingExistingMath,
  onConfirm,
}) => {
  const computeDefaultPlacement = (): MathPlacementMode => {
    if (isUpdatingExistingMath || hasSelection) return 'replace';
    return 'cursor';
  };

  const [selectedPlacement, setSelectedPlacement] = useState<MathPlacementMode>(
    computeDefaultPlacement,
  );

  useEffect(() => {
    if (open) {
      setSelectedPlacement(computeDefaultPlacement());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, hasSelection, isUpdatingExistingMath]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isUpdatingExistingMath ? 'Update Equation' : 'Insert Equation'}
          </DialogTitle>
          <DialogDescription>
            Choose where to place the equation inside your note.
          </DialogDescription>
        </DialogHeader>

        <div
          role="radiogroup"
          aria-label="Equation placement"
          className="space-y-2 py-1"
        >
          {PLACEMENT_OPTIONS.map(({ value, label, description, icon: Icon }) => {
            const checked = selectedPlacement === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => setSelectedPlacement(value)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all',
                  checked
                    ? 'border-[#0066FF] bg-[#0066FF]/10 ring-1 ring-[#0066FF]'
                    : 'border-border bg-card hover:border-[#0066FF]/40 hover:bg-accent/50',
                )}
              >
                <div
                  className={cn(
                    'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                    checked
                      ? 'bg-[#0066FF] text-white'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {label}
                    </span>
                    {value === 'cursor' && !isUpdatingExistingMath && !hasSelection && (
                      <span className="rounded-full bg-[#0066FF]/15 px-2 py-0.5 text-[10px] font-semibold text-[#0066FF] dark:text-[#38BDF8]">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              onConfirm(selectedPlacement);
              onOpenChange(false);
            }}
          >
            Confirm Insert
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
