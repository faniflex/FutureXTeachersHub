import React, { useState } from 'react';
import { Eye, Pencil, Plus, SlidersHorizontal } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { AddBlockMenuItems } from '@/components/editor/AddBlockMenuItems';
import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/utils/cn';

export const MobileBottomBar: React.FC = () => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const mode = useEditorStore((s) => s.mode);
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const hoveredBlock = useEditorStore((s) => s.hoveredBlock);
  const setMode = useEditorStore((s) => s.setMode);
  const setMobileDrawerOpen = useEditorStore((s) => s.setMobileDrawerOpen);

  const [addOpen, setAddOpen] = useState(false);

  if (!parsedDoc) return null;

  const targetBlockId =
    selectedElement?.kind === 'text'
      ? selectedElement.blockId
      : hoveredBlock?.blockId ?? null;

  return (
    <nav
      aria-label="Mobile quick actions"
      className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t bg-card/95 px-2 backdrop-blur safe-bottom md:hidden"
    >
      <button
        type="button"
        onClick={() => setMode(mode === 'edit' ? 'preview' : 'edit')}
        className={cn(
          'flex min-w-[72px] flex-col items-center justify-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium',
          mode === 'edit' ? 'text-primary' : 'text-foreground',
        )}
      >
        {mode === 'edit' ? (
          <>
            <Eye className="h-4 w-4" />
            <span>Preview</span>
          </>
        ) : (
          <>
            <Pencil className="h-4 w-4" />
            <span>Edit</span>
          </>
        )}
      </button>

      <Popover open={addOpen} onOpenChange={setAddOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex min-w-[84px] items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </button>
        </PopoverTrigger>
        <PopoverContent side="top" align="center" className="w-56 p-1.5">
          <AddBlockMenuItems
            targetBlockId={targetBlockId}
            onClose={() => setAddOpen(false)}
          />
        </PopoverContent>
      </Popover>

      <button
        type="button"
        onClick={() => setMobileDrawerOpen(true)}
        className="flex min-w-[72px] flex-col items-center justify-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium text-foreground"
      >
        <SlidersHorizontal className="h-4 w-4" />
        <span>Settings</span>
      </button>
    </nav>
  );
};
