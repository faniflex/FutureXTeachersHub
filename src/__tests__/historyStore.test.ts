import { beforeEach, describe, expect, it } from 'vitest';
import { useHistoryStore } from '@/store/historyStore';

describe('historyStore', () => {
  beforeEach(() => {
    useHistoryStore.getState().clearHistory();
  });

  it('tracks undo/redo and deduplicates large Base64 payloads', () => {
    const bigBase64 = 'data:image/png;base64,' + 'A'.repeat(600);
    const store = useHistoryStore.getState();

    store.initHistory('<p>Initial</p>');
    store.pushSnapshot(`<p>With image</p><img src="${bigBase64}" />`);
    store.pushSnapshot(`<p>Edited text</p><img src="${bigBase64}" />`);

    const stateAfter = useHistoryStore.getState();
    expect(Object.keys(stateAfter.assets)).toHaveLength(1);
    expect(stateAfter.snapshots[1]).toContain('vhe-asset://asset_1');
    expect(stateAfter.snapshots[2]).toContain('vhe-asset://asset_1');

    const undone = useHistoryStore.getState().undo();
    expect(undone).toContain('<p>With image</p>');
    expect(undone).toContain(bigBase64);

    const undone2 = useHistoryStore.getState().undo();
    expect(undone2).toBe('<p>Initial</p>');

    const redone = useHistoryStore.getState().redo();
    expect(redone).toContain('<p>With image</p>');
  });
});
