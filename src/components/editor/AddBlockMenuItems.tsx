import React from 'react';
import {
  Heading2,
  ImagePlus,
  List,
  Music2,
  Pilcrow,
  Quote,
  Sigma,
} from 'lucide-react';
import { useMediaPicker } from '@/components/media/MediaUploader';
import { useEditorStore } from '@/store/editorStore';
import type { BlockKind, MediaKind } from '@/types/editor';
import { cn } from '@/utils/cn';

interface BlockOption {
  act: BlockKind;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const BLOCK_OPTIONS: BlockOption[] = [
  {
    act: 'paragraph',
    label: 'Paragraph',
    subtitle: 'Text block',
    icon: Pilcrow,
  },
  {
    act: 'heading',
    label: 'Heading',
    subtitle: 'Section title',
    icon: Heading2,
  },
  {
    act: 'list',
    label: 'Bullet list',
    subtitle: 'Bulleted items',
    icon: List,
  },
  {
    act: 'quote',
    label: 'Quote',
    subtitle: 'Blockquote',
    icon: Quote,
  },
];

interface MediaOption {
  act: MediaKind;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MEDIA_OPTIONS: MediaOption[] = [
  {
    act: 'image',
    label: 'Add image',
    subtitle: 'Embedded as Base64',
    icon: ImagePlus,
  },
  {
    act: 'audio',
    label: 'Add audio',
    subtitle: 'Embedded as Base64',
    icon: Music2,
  },
];

interface AddBlockMenuItemsProps {
  targetBlockId: string | null;
  fromToolbar?: boolean;
  showSubtitles?: boolean;
  role?: 'menuitem';
  onClose: () => void;
}

export const AddBlockMenuItems: React.FC<AddBlockMenuItemsProps> = ({
  targetBlockId,
  fromToolbar = false,
  showSubtitles = false,
  role,
  onClose,
}) => {
  const insertBlock = useEditorStore((s) => s.insertBlock);
  const setInsertAnchorBlockId = useEditorStore((s) => s.setInsertAnchorBlockId);
  const setEquationBuilderOpen = useEditorStore((s) => s.setEquationBuilderOpen);
  const { openMediaPicker } = useMediaPicker();

  const handleAction = (act: BlockKind | MediaKind) => {
    onClose();
    if (act === 'image' || act === 'audio') {
      openMediaPicker({ kind: act, targetBlockId });
      return;
    }
    insertBlock(act, { targetBlockId, fromToolbar });
  };

  const handleOpenEquation = () => {
    onClose();
    setInsertAnchorBlockId(targetBlockId);
    setEquationBuilderOpen(true);
  };

  return (
    <>
      <div className="space-y-0.5">
        {BLOCK_OPTIONS.map(({ act, label, subtitle, icon: Icon }) => (
          <button
            key={act}
            type="button"
            role={role}
            data-act={act}
            onClick={() => handleAction(act)}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-foreground transition-colors hover:bg-accent',
              showSubtitles ? 'py-2 sm:py-1.5' : 'py-2.5 sm:py-2',
            )}
          >
            <Icon className="h-4 w-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <div className="font-medium leading-tight">{label}</div>
              {showSubtitles && (
                <div className="text-[11px] text-muted-foreground">
                  {subtitle}
                </div>
              )}
            </div>
          </button>
        ))}
      </div>

      <div role="separator" className="my-1.5 h-px bg-border" />

      <div className="space-y-0.5">
        {MEDIA_OPTIONS.map(({ act, label, subtitle, icon: Icon }) => (
          <button
            key={act}
            type="button"
            role={role}
            data-act={act}
            onClick={() => handleAction(act)}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-foreground transition-colors hover:bg-accent',
              showSubtitles ? 'py-2 sm:py-1.5' : 'py-2.5 sm:py-2',
            )}
          >
            <Icon className="h-4 w-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <div className="font-medium leading-tight">{label}</div>
              {showSubtitles && (
                <div className="text-[11px] text-muted-foreground">
                  {subtitle}
                </div>
              )}
            </div>
          </button>
        ))}

        <button
          type="button"
          role={role}
          data-math-act="equation"
          onClick={handleOpenEquation}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-foreground transition-colors hover:bg-accent',
            showSubtitles ? 'py-1.5' : 'py-2',
          )}
        >
          <Sigma className="h-4 w-4 shrink-0 text-primary" />
          <div className="min-w-0">
            <div className="font-medium leading-tight">Equation</div>
            {showSubtitles && (
              <div className="text-[11px] text-muted-foreground">
                Visual MathJax builder
              </div>
            )}
          </div>
        </button>
      </div>
    </>
  );
};
