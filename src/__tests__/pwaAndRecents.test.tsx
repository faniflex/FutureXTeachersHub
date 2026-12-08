import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';
import { parseHtmlDocument } from '@/services/htmlParser';
import { useEditorStore } from '@/store/editorStore';

describe('Sidebar menus, Browser Data recents & PWA Install button', () => {
  beforeEach(async () => {
    useEditorStore.getState().clearDocument();
    await useEditorStore.getState().clearRecentDocuments();
  });

  it('renders only Dashboard, Note Editor, Resource Library, Analytics, and Settings in the left sidebar', () => {
    render(<AppSidebar />);

    const nav = screen.getByRole('navigation', { name: /workspace navigation/i });
    const labels = Array.from(nav.querySelectorAll('button')).map((b) =>
      b.textContent?.trim(),
    );

    expect(labels).toEqual([
      'Dashboard',
      'Note Editor',
      'Resource Library',
      'Analytics',
      'Settings',
    ]);
    expect(screen.queryByText(/Teaching Resources/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Math Workspace/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/AI Tools/i)).not.toBeInTheDocument();
  });

  it('stores opened and edited lessons in browser data recents and supports delete/clear', async () => {
    const html = '<!DOCTYPE html><html><head><title>Kinematics</title></head><body><p>Velocity</p></body></html>';
    const parsedDoc = parseHtmlDocument(html);

    useEditorStore.getState().setDocument({
      rawSourceHtml: html,
      parsedDoc,
      filename: 'kinematics.html',
    });

    expect(useEditorStore.getState().recentDocuments.length).toBe(1);
    expect(useEditorStore.getState().recentDocuments[0].filename).toBe(
      'kinematics.html',
    );

    await useEditorStore.getState().deleteRecentDocument('kinematics.html');
    expect(useEditorStore.getState().recentDocuments).toEqual([]);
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
