import React from 'react';
import {
  Download,
  Eye,
  FilePlus2,
  FolderOpen,
  Heading2,
  ImagePlus,
  List,
  MoreVertical,
  Music2,
  PanelRightOpen,
  Pencil,
  Pilcrow,
  Quote,
  Redo2,
  Sparkles,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BlockKind } from '@/types/editor';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useMediaPicker } from '@/components/media/MediaUploader';
import { useDocument } from '@/hooks/useDocument';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/utils/cn';

interface TopNavbarProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const filename = useEditorStore((s) => s.filename);
  const mode = useEditorStore((s) => s.mode);
  const zoom = useEditorStore((s) => s.zoom);
  const fitToWidth = useEditorStore((s) => s.fitToWidth);
  const isDirty = useEditorStore((s) => s.isDirty);
  const isSidePanelOpen = useEditorStore((s) => s.isSidePanelOpen);
  const selectedElement = useEditorStore((s) => s.selectedElement);
  const hoveredBlock = useEditorStore((s) => s.hoveredBlock);

  const setMode = useEditorStore((s) => s.setMode);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setFitToWidth = useEditorStore((s) => s.setFitToWidth);
  const setSidePanelOpen = useEditorStore((s) => s.setSidePanelOpen);
  const setMobileDrawerOpen = useEditorStore((s) => s.setMobileDrawerOpen);
  const setImportDialogOpen = useEditorStore((s) => s.setImportDialogOpen);
  const setExportDialogOpen = useEditorStore((s) => s.setExportDialogOpen);
  const insertBlock = useEditorStore((s) => s.insertBlock);

  const { openHtmlPicker, openMediaPicker } = useMediaPicker();
  const { loadSampleNote } = useDocument();
  const { isMobile, isDesktop } = useResponsiveLayout();

  const hasDoc = Boolean(parsedDoc);

  const handleInsertFromToolbar = (kind: BlockKind) => {
    const currentSelected = useEditorStore.getState().selectedElement;
    const targetBlockId =
      currentSelected?.kind === 'text' ? currentSelected.blockId : null;
    insertBlock(kind, { targetBlockId, fromToolbar: true });
  };

  return (
    <header
      role="banner"
      className="z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-card px-2.5 shadow-sm sm:px-4"
    >
      {/* Left: Brand + Open + Export */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex items-center gap-2 pr-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
            <Pencil className="h-4 w-4" />
          </div>
          <div className="hidden min-w-0 sm:block">
            <div className="truncate text-sm font-bold leading-tight text-foreground">
              Visual HTML Notes
            </div>
            {hasDoc && (
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="max-w-[160px] truncate">{filename}</span>
                {isDirty && (
                  <span
                    title="Unsaved edits"
                    className="inline-block h-1.5 w-1.5 rounded-full bg-amber-500"
                  />
                )}
              </div>
            )}
          </div>
        </div>

        <Separator orientation="vertical" className="hidden h-6 sm:block" />

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size={isMobile ? 'icon' : 'sm'}
              onClick={openHtmlPicker}
              aria-label="Open HTML file"
            >
              <FolderOpen className="h-4 w-4" />
              <span className="hidden md:inline">Open HTML</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Open an .html or .htm file</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size={isMobile ? 'icon' : 'sm'}
              disabled={!hasDoc}
              onClick={() => setExportDialogOpen(true)}
              aria-label="Save and export HTML"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Export standalone HTML (Ctrl+S)</TooltipContent>
        </Tooltip>
      </div>

      {/* Center: Undo/Redo + Edit/Preview + Zoom */}
      <div className="flex items-center gap-1.5">
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                disabled={!canUndo}
                onClick={onUndo}
                aria-label="Undo"
              >
                <Undo2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Undo (Ctrl+Z)</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                disabled={!canRedo}
                onClick={onRedo}
                aria-label="Redo"
              >
                <Redo2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Redo (Ctrl+Y)</TooltipContent>
          </Tooltip>
        </div>

        {!isMobile && (
          <>
            <Separator orientation="vertical" className="h-6" />

            <div
              role="group"
              aria-label="Editor mode"
              className="inline-flex rounded-lg border bg-muted/60 p-0.5"
            >
              <button
                type="button"
                disabled={!hasDoc}
                onClick={() => setMode('edit')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-45',
                  mode === 'edit'
                    ? 'bg-card text-primary shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                disabled={!hasDoc}
                onClick={() => setMode('preview')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-45',
                  mode === 'preview'
                    ? 'bg-card text-primary shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Eye className="h-3.5 w-3.5" />
                Preview
              </button>
            </div>
          </>
        )}

        {isDesktop && (
          <>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-0.5 rounded-lg border bg-card px-1 py-0.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    disabled={!hasDoc}
                    onClick={() => setZoom((fitToWidth ? 100 : zoom) - 10)}
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom out</TooltipContent>
              </Tooltip>

              <button
                type="button"
                disabled={!hasDoc}
                onClick={() => setFitToWidth(!fitToWidth)}
                title="Toggle Fit Width / 100%"
                className="min-w-[54px] rounded px-1.5 py-1 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-45"
              >
                {fitToWidth ? 'Fit' : `${zoom}%`}
              </button>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    disabled={!hasDoc}
                    onClick={() => setZoom((fitToWidth ? 100 : zoom) + 10)}
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom in</TooltipContent>
              </Tooltip>
            </div>
          </>
        )}
      </div>

      {/* Right: Block insert buttons / Quick media / Panel toggle / More options */}
      <div className="flex items-center gap-1.5">
        {!isMobile && (
          <>
            <div
              role="group"
              aria-label="Insert block"
              className="flex items-center gap-1"
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!hasDoc}
                    onClick={() => handleInsertFromToolbar('heading')}
                    aria-label="Heading"
                    className="h-8 gap-1 px-2 text-xs"
                  >
                    <Heading2 className="h-3.5 w-3.5 text-primary" />
                    <span>Heading</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Insert heading after selected block</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!hasDoc}
                    onClick={() => handleInsertFromToolbar('paragraph')}
                    aria-label="Text"
                    className="h-8 gap-1 px-2 text-xs"
                  >
                    <Pilcrow className="h-3.5 w-3.5 text-primary" />
                    <span>Text</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Insert paragraph after selected block</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!hasDoc}
                    onClick={() => handleInsertFromToolbar('list')}
                    aria-label="List"
                    className="h-8 gap-1 px-2 text-xs"
                  >
                    <List className="h-3.5 w-3.5 text-primary" />
                    <span>List</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Insert bullet list after selected block</TooltipContent>
              </Tooltip>
            </div>
            <Separator orientation="vertical" className="h-6" />
          </>
        )}

        {isDesktop && !isSidePanelOpen && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSidePanelOpen(true)}
                aria-label="Open inspector panel"
              >
                <PanelRightOpen className="h-4 w-4" />
                <span>Settings</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Open document & media settings</TooltipContent>
          </Tooltip>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="More options">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Document Actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => setImportDialogOpen(true)}>
              <FilePlus2 className="h-4 w-4" />
              Import / Drop HTML…
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void loadSampleNote()}>
              <Sparkles className="h-4 w-4 text-primary" />
              Load Sample MathJax Notes
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuLabel>Insert Block</DropdownMenuLabel>
            <DropdownMenuItem
              disabled={!hasDoc}
              onClick={() => handleInsertFromToolbar('paragraph')}
            >
              <Pilcrow className="h-4 w-4" />
              Text (Paragraph)
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!hasDoc}
              onClick={() => handleInsertFromToolbar('heading')}
            >
              <Heading2 className="h-4 w-4" />
              Heading
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!hasDoc}
              onClick={() => handleInsertFromToolbar('list')}
            >
              <List className="h-4 w-4" />
              Bullet List
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!hasDoc}
              onClick={() => handleInsertFromToolbar('quote')}
            >
              <Quote className="h-4 w-4" />
              Quote
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuLabel>Insert Media</DropdownMenuLabel>
            <DropdownMenuItem
              disabled={!hasDoc}
              onClick={() =>
                openMediaPicker({
                  kind: 'image',
                  targetBlockId:
                    selectedElement?.kind === 'text'
                      ? selectedElement.blockId
                      : hoveredBlock?.blockId ?? null,
                })
              }
            >
              <ImagePlus className="h-4 w-4" />
              Add Image
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!hasDoc}
              onClick={() =>
                openMediaPicker({
                  kind: 'audio',
                  targetBlockId:
                    selectedElement?.kind === 'text'
                      ? selectedElement.blockId
                      : hoveredBlock?.blockId ?? null,
                })
              }
            >
              <Music2 className="h-4 w-4" />
              Add Audio
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() =>
                isDesktop
                  ? setSidePanelOpen(!isSidePanelOpen)
                  : setMobileDrawerOpen(true)
              }
            >
              <PanelRightOpen className="h-4 w-4" />
              {isDesktop
                ? isSidePanelOpen
                  ? 'Hide Settings Panel'
                  : 'Show Settings Panel'
                : 'Open Document Settings'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
