import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExportDialog } from '@/components/dialogs/ExportDialog';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';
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

  it('renders only Note Editor and MathJax Converter in the left sidebar', () => {
    render(<AppSidebar />);

    const nav = screen.getByRole('navigation', { name: /workspace navigation/i });
    const labels = Array.from(nav.querySelectorAll('button')).map((b) =>
      b.textContent?.trim(),
    );

    expect(labels).toEqual(['Note Editor', 'MathJax Converter']);
    expect(screen.queryByText(/Dashboard/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Resource Library/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Analytics/i)).not.toBeInTheDocument();
  });

  it('converts plain math expressions into MathJax LaTeX delimiters', () => {
    const latex = convertExpressionToLatex('(a+b)/(c+d) + sqrt(x^2 + 1) >= 0');
    expect(latex).toContain('\\frac{a+b}{c+d}');
    expect(latex).toContain('\\sqrt{x^2 + 1}');
    expect(latex).toContain('\\ge');
    expect(formatMathJaxDelimiter(latex, 'display')).toMatch(/^\$\$.*\$\$$/);
    expect(formatMathJaxDelimiter(latex, 'inline')).toMatch(/^\\\(.*\\\)$/);
  });

  it('renders streamlined ExportDialog without verbose info or offline MathJax bundle copy', () => {
    const parsedDoc = parseHtmlDocument(
      '<!DOCTYPE html><html><head><title>T</title><script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js"></script></head><body><p>Hi</p></body></html>',
    );
    useEditorStore.setState({
      parsedDoc,
      isExportDialogOpen: true,
    });

    render(<ExportDialog />);

    expect(screen.getByText('Export HTML')).toBeInTheDocument();
    expect(screen.queryByText(/What gets included/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Embed offline MathJax runtime/i),
    ).not.toBeInTheDocument();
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
