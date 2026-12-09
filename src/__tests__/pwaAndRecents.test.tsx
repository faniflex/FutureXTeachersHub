import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExportDialog } from '@/components/dialogs/ExportDialog';
import { EditorWorkspace } from '@/components/editor/EditorWorkspace';
import * as IframeWrapperModule from '@/components/editor/IframeWrapper';
import { TopNavbar } from '@/components/layout/TopNavbar';
import { MediaUploaderProvider } from '@/components/media/MediaUploader';
import { SettingsPanel } from '@/components/panels/SettingsPanel';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';
import { TooltipProvider } from '@/components/ui/tooltip';
import * as htmlExporterModule from '@/services/htmlExporter';
import { parseHtmlDocument } from '@/services/htmlParser';
import {
  convertExpressionToLatex,
  formatMathJaxDelimiter,
} from '@/services/mathExpressionConverter';
import { useEditorStore } from '@/store/editorStore';

describe('Sidebar menus, MathJax converter, Export dialog & PWA Install button', () => {
  beforeEach(async () => {
    useEditorStore.getState().clearDocument();
    await useEditorStore.getState().clearRecentDocuments();
  });

  it('hides left sidebar and Install App button from workspace UI, keeps only 3 header elements, and removes Analytics from Inspector', () => {
    const parsedDoc = parseHtmlDocument(
      '<!DOCTYPE html><html><head><title>T</title></head><body><p>Hi</p></body></html>',
    );
    useEditorStore.setState({
      parsedDoc,
      filename: 'lesson-1.html',
      isSidePanelOpen: true,
    });

    render(
      <TooltipProvider>
        <MediaUploaderProvider>
          <EditorWorkspace />
        </MediaUploaderProvider>
      </TooltipProvider>,
    );

    expect(
      screen.queryByRole('navigation', { name: /workspace navigation/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /install app/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /notifications/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /settings/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Analytics/i })).not.toBeInTheDocument();

    // Header contains Logo + App Name, File Name, and Dark/Light Mode toggle
    expect(
      screen.getByRole('heading', { name: 'FutureX Teachers Hub' }),
    ).toBeInTheDocument();
    expect(screen.getByText('lesson-1.html')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /switch to dark mode/i }),
    ).toBeInTheDocument();

    // Inspector keeps Media section only
    expect(
      screen.getByRole('complementary', { name: /media inspector panel/i }),
    ).toBeInTheDocument();
  });

  it('renders TopNavbar with only Logo + App Name, File Name, and Dark/Light Mode button', () => {
    useEditorStore.setState({
      parsedDoc: parseHtmlDocument(
        '<!DOCTYPE html><html><head><title>T</title></head><body><p>Hi</p></body></html>',
      ),
      filename: 'algebra.html',
    });

    render(
      <TooltipProvider>
        <MediaUploaderProvider>
          <TopNavbar />
          <SettingsPanel />
        </MediaUploaderProvider>
      </TooltipProvider>,
    );

    expect(screen.getByText('FutureX Teachers Hub')).toBeInTheDocument();
    expect(screen.getByText('algebra.html')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /switch to dark mode/i }),
    ).toBeInTheDocument();
  });

  it('converts plain math expressions into MathJax LaTeX delimiters', () => {
    const latex = convertExpressionToLatex('(a+b)/(c+d) + sqrt(x^2 + 1) >= 0');
    expect(latex).toContain('\\frac{a+b}{c+d}');
    expect(latex).toContain('\\sqrt{x^2 + 1}');
    expect(latex).toContain('\\ge');
    expect(formatMathJaxDelimiter(latex, 'display')).toMatch(/^\$\$.*\$\$$/);
    expect(formatMathJaxDelimiter(latex, 'inline')).toMatch(/^\\\(.*\\\)$/);
  });

  it('renders streamlined ExportDialog and shows post-export Telegram sharing links on completion', async () => {
    const parsedDoc = parseHtmlDocument(
      '<!DOCTYPE html><html><head><title>T</title><script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js"></script></head><body><p>Hi</p></body></html>',
    );
    const bodySpy = vi
      .spyOn(IframeWrapperModule, 'requestCleanBodyFromIframe')
      .mockResolvedValue('<p>Hi</p>');
    const downloadSpy = vi
      .spyOn(htmlExporterModule, 'triggerHtmlDownload')
      .mockReturnValue('T-edited.html');

    useEditorStore.setState({
      parsedDoc,
      isExportDialogOpen: true,
      bridgeSend: vi.fn(),
    });

    render(<ExportDialog />);

    expect(screen.getByText('Export HTML')).toBeInTheDocument();
    expect(screen.queryByText(/What gets included/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Embed offline MathJax runtime/i),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Download HTML/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Share this document with the Note Developers'),
      ).toBeInTheDocument();
    });

    const fanuelLink = screen.getByRole('link', { name: /Fanuel/i });
    const woldeLink = screen.getByRole('link', { name: /Woldemariam/i });
    expect(fanuelLink).toHaveAttribute('href', 'https://t.me/fanuel_exe');
    expect(woldeLink).toHaveAttribute('href', 'https://t.me/sonempireg');
    expect(fanuelLink).toHaveTextContent('@fanuel_exe');
    expect(woldeLink).toHaveTextContent('@sonempireg');

    bodySpy.mockRestore();
    downloadSpy.mockRestore();
  });

  it('shows Install App button on beforeinstallprompt and hides it after appinstalled', async () => {
    render(<InstallAppButton />);

    expect(
      screen.queryByRole('button', { name: /install app/i }),
    ).not.toBeInTheDocument();

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const installEvent = new Event('beforeinstallprompt') as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
    };
    installEvent.prompt = promptMock;
    installEvent.userChoice = Promise.resolve({
      outcome: 'accepted',
      platform: 'web',
    });

    act(() => {
      window.dispatchEvent(installEvent);
    });

    const btn = screen.getByRole('button', { name: /install app/i });
    expect(btn).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(btn);
      await installEvent.userChoice;
    });
    expect(promptMock).toHaveBeenCalledTimes(1);

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });

    expect(
      screen.queryByRole('button', { name: /install app/i }),
    ).not.toBeInTheDocument();
  });
});
