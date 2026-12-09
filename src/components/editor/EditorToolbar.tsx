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
  Sigma,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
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
import type { BlockKind } from '@/types/editor';
import { cn } from '@/utils/cn';

interface EditorToolbarProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const parsedDoc = useEditorStore((s) => s.parsedDoc);
  const mode = useEditorStore((s) => s.mode);
  const zoom = useEditorStore((s) => s.zoom);
  const fitToWidth = useEditorStore((s) => s.fitToWidth);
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
  const isEquationBuilderOpen = useEditorStore((s) => s.isEquationBuilderOpen);
  const setEquationBuilderOpen = useEditorStore((s) => s.setEquationBuilderOpen);
  const insertBlock = useEditorStore((s) => s.insertBlock);

  const { openHtmlPicker, openMediaPicker } = useMediaPicker();
  const { createBlankLesson } = useDocument();
  const { isMobile, isTablet, isDesktop } = useResponsiveLayout();

  const hasDoc = Boolean(parsedDoc);

  const handleInsertFromToolbar = (kind: BlockKind) => {
    const currentSelected = useEditorStore.getState().selectedElement;
    const targetBlockId =
      currentSelected?.kind === 'text' ? currentSelected.blockId : null;
    insertBlock(kind, { targetBlockId, fromToolbar: true });
  };

  const mediaTargetBlockId =
    selectedElement?.kind === 'text'
      ? selectedElement.blockId
      : hoveredBlock?.blockId ?? null;

  return (
    <div
      role="toolbar"
      aria-label="Lesson editor toolbar"
      className="z-20 flex flex-wrap items-center justify-between gap-2 border-b bg-card/90 px-3 py-2 backdrop-blur-md sm:px-4"
    >
      {/* Document file & export actions */}
      <div className="flex items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size={isMobile ? 'icon' : 'sm'}
              onClick={openHtmlPicker}
              aria-label="Open HTML file"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Open HTML</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Open an .html or .htm lesson file</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size={isMobile ? 'icon' : 'sm'}
              disabled={!hasDoc}
              onClick={() => setExportDialogOpen(true)}
              aria-label="Save and export HTML"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Publish / Export standalone HTML (Ctrl+S)</TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="mx-0.5 hidden h-5 sm:block" />

        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-lg md:h-8 md:w-8"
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
                className="h-9 w-9 rounded-lg md:h-8 md:w-8"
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
      </div>

      {/* Center: Mode Toggle + Space + Block & Media Authoring Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {!isMobile && (
          <div
            role="group"
            aria-label="Editor mode"
            className="inline-flex rounded-xl border bg-muted/60 p-0.5"
          >
            <button
              type="button"
              disabled={!hasDoc}
              onClick={() => setMode('edit')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all disabled:opacity-45',
                mode === 'edit'
                  ? 'bg-card text-[#0066FF] shadow-sm dark:text-[#38BDF8]'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Pencil className="h-3.5 w-3.5" />
              HTML Editor
            </button>
            <button
              type="button"
              disabled={!hasDoc}
              onClick={() => setMode('preview')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all disabled:opacity-45',
                mode === 'preview'
                  ? 'bg-card text-[#0066FF] shadow-sm dark:text-[#38BDF8]'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Eye className="h-3.5 w-3.5" />
              Live Preview
            </button>
          </div>
        )}

        {!isMobile && (
          <>
            <div className="ml-3 flex items-center gap-2">
              <Separator orientation="vertical" className="h-5" />
              <div
                role="group"
                aria-label="Insert HTML block"
                className="flex items-center gap-1 rounded-xl border bg-muted/35 p-0.5"
              >
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!hasDoc}
                    onClick={() => handleInsertFromToolbar('heading')}
                    aria-label="Heading"
                    className="h-7 gap-1 rounded-lg px-2 text-xs hover:bg-card hover:text-[#0066FF]"
                  >
                    <Heading2 className="h-3.5 w-3.5 text-[#0066FF] dark:text-[#38BDF8]" />
                    <span>Heading</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Insert heading (H2)</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!hasDoc}
                    onClick={() => handleInsertFromToolbar('paragraph')}
                    aria-label="Text"
                    className="h-7 gap-1 rounded-lg px-2 text-xs hover:bg-card hover:text-[#0066FF]"
                  >
                    <Pilcrow className="h-3.5 w-3.5 text-[#0066FF] dark:text-[#38BDF8]" />
                    <span>Text</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Insert paragraph block</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!hasDoc}
                    onClick={() => handleInsertFromToolbar('list')}
                    aria-label="List"
                    className="h-7 gap-1 rounded-lg px-2 text-xs hover:bg-card hover:text-[#0066FF]"
                  >
                    <List className="h-3.5 w-3.5 text-[#0066FF] dark:text-[#38BDF8]" />
                    <span>List</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Insert bullet list</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!hasDoc}
                    onClick={() => handleInsertFromToolbar('quote')}
                    aria-label="Quote"
                    className="hidden h-7 gap-1 rounded-lg px-2 text-xs hover:bg-card hover:text-[#0066FF] xl:inline-flex"
                  >
                    <Quote className="h-3.5 w-3.5 text-[#0066FF] dark:text-[#38BDF8]" />
                    <span>Quote</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Insert blockquote callout</TooltipContent>
              </Tooltip>
            </div>

            <div className="hidden items-center gap-1 rounded-xl border bg-muted/35 p-0.5 md:flex">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!hasDoc}
                    onClick={() =>
                      openMediaPicker({
                        kind: 'image',
                        targetBlockId: mediaTargetBlockId,
                      })
                    }
                    className="h-7 gap-1 rounded-lg px-2 text-xs hover:bg-card hover:text-[#0066FF]"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-[#2D7FF9]" />
                    <span>Image</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Insert image</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!hasDoc}
                    onClick={() =>
                      openMediaPicker({
                        kind: 'audio',
                        targetBlockId: mediaTargetBlockId,
                      })
                    }
                    className="h-7 gap-1 rounded-lg px-2 text-xs hover:bg-card hover:text-[#0066FF]"
                  >
                    <Music2 className="h-3.5 w-3.5 text-[#2D7FF9]" />
                    <span>Audio</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Insert audio</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!hasDoc}
                    aria-pressed={isEquationBuilderOpen}
                    onClick={() => setEquationBuilderOpen(!isEquationBuilderOpen)}
                    aria-label="Insert Equation"
                    className={cn(
                      'h-7 gap-1 rounded-lg px-2 text-xs hover:bg-card hover:text-[#0066FF]',
                      isEquationBuilderOpen &&
                        'bg-[#0066FF] text-white hover:bg-[#0066FF]/90 hover:text-white',
                    )}
                  >
                    <Sigma className="h-3.5 w-3.5" />
                    <span>Equation</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Insert Math Equation Builder</TooltipContent>
              </Tooltip>
            </div>
            </div>
          </>
        )}
      </div>

      {/* Right: Zoom + Inspector Panel + More Actions */}
      <div className="flex items-center gap-1.5">
        {isDesktop && (
          <div className="flex items-center gap-0.5 rounded-xl border bg-card px-1 py-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 rounded-lg"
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
              className="min-w-[48px] rounded-lg px-1.5 py-1 text-xs font-semibold text-foreground hover:bg-accent disabled:opacity-45"
            >
              {fitToWidth ? 'Fit' : `${zoom}%`}
            </button>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 rounded-lg"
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
        )}

        {((isDesktop && !isSidePanelOpen) || isTablet) && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  isTablet ? setMobileDrawerOpen(true) : setSidePanelOpen(true)
                }
                aria-label="Open inspector panel"
              >
                <PanelRightOpen className="h-3.5 w-3.5" />
                <span>Inspector</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Open Media Inspector</TooltipContent>
          </Tooltip>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-lg md:h-8 md:w-8"
              aria-label="More editor actions"
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-xl">
            <DropdownMenuLabel>Lesson Actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => setImportDialogOpen(true)}>
              <FilePlus2 className="h-4 w-4" />
              Import / Drop HTML…
            </DropdownMenuItem>
            <DropdownMenuItem onClick={createBlankLesson}>
              <FolderOpen className="h-4 w-4 text-[#0066FF]" />
              New Blank HTML Lesson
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
                  targetBlockId: mediaTargetBlockId,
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
                  targetBlockId: mediaTargetBlockId,
                })
              }
            >
              <Music2 className="h-4 w-4" />
              Add Audio
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!hasDoc}
              onClick={() => setEquationBuilderOpen(true)}
            >
              <Sigma className="h-4 w-4 text-[#0066FF]" />
              Equation Builder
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
                  ? 'Hide Media Panel'
                  : 'Show Media Panel'
                : 'Open Media Inspector'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};
