import { create } from 'zustand';

const MAX_HISTORY = 40;
const ASSET_PREFIX = 'vhe-asset://';
const DATA_URL_ATTR_RE = /(src=["'])(data:[^"']+)(["'])/gi;
const ASSET_PLACEHOLDER_RE = /vhe-asset:\/\/([a-z0-9_]+)/gi;

interface HistoryState {
  snapshots: string[];
  index: number;
  assets: Record<string, string>;
  nextAssetSeq: number;

  canUndo: () => boolean;
  canRedo: () => boolean;
  currentResolvedHtml: () => string | null;
  initHistory: (initialBodyHtml: string) => void;
  pushSnapshot: (bodyHtml: string) => void;
  undo: () => string | null;
  redo: () => string | null;
  clearHistory: () => void;
}

function internDataUrls(
  html: string,
  assets: Record<string, string>,
  nextAssetSeq: number,
): {
  compactHtml: string;
  assets: Record<string, string>;
  nextAssetSeq: number;
} {
  let updatedAssets = assets;
  let seq = nextAssetSeq;

  // Build reverse lookup only if we encounter data URLs
  let reverseMap: Map<string, string> | null = null;
  const ensureReverse = () => {
    if (reverseMap) return reverseMap;
    reverseMap = new Map<string, string>();
    for (const [id, dataUrl] of Object.entries(updatedAssets)) {
      reverseMap.set(dataUrl, id);
    }
    return reverseMap;
  };

  const compactHtml = html.replace(
    DATA_URL_ATTR_RE,
    (_full, prefix: string, dataUrl: string, suffix: string) => {
      // Only intern non-trivial Base64 payloads (>256 chars)
      if (dataUrl.length < 256) return `${prefix}${dataUrl}${suffix}`;
      const rev = ensureReverse();
      let assetId = rev.get(dataUrl);
      if (!assetId) {
        assetId = `asset_${seq++}`;
        if (updatedAssets === assets) {
          updatedAssets = { ...assets };
        }
        updatedAssets[assetId] = dataUrl;
        rev.set(dataUrl, assetId);
      }
      return `${prefix}${ASSET_PREFIX}${assetId}${suffix}`;
    },
  );

  return { compactHtml, assets: updatedAssets, nextAssetSeq: seq };
}

export function resolveAssetPlaceholders(
  compactHtml: string,
  assets: Record<string, string>,
): string {
  return compactHtml.replace(ASSET_PLACEHOLDER_RE, (full, assetId: string) => {
    return assets[assetId] ?? full;
  });
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  snapshots: [],
  index: -1,
  assets: {},
  nextAssetSeq: 1,

  canUndo: () => get().index > 0,
  canRedo: () => {
    const { index, snapshots } = get();
    return index >= 0 && index < snapshots.length - 1;
  },

  currentResolvedHtml: () => {
    const { snapshots, index, assets } = get();
    if (index < 0 || index >= snapshots.length) return null;
    return resolveAssetPlaceholders(snapshots[index], assets);
  },

  initHistory: (initialBodyHtml) => {
    const { compactHtml, assets, nextAssetSeq } = internDataUrls(
      initialBodyHtml,
      {},
      1,
    );
    set({
      snapshots: [compactHtml],
      index: 0,
      assets,
      nextAssetSeq,
    });
  },

  pushSnapshot: (bodyHtml) => {
    const state = get();
    const { compactHtml, assets, nextAssetSeq } = internDataUrls(
      bodyHtml,
      state.assets,
      state.nextAssetSeq,
    );

    if (state.index >= 0 && state.snapshots[state.index] === compactHtml) {
      return;
    }

    const sliced = state.snapshots.slice(0, state.index + 1);
    sliced.push(compactHtml);
    if (sliced.length > MAX_HISTORY) {
      sliced.shift();
    }

    set({
      snapshots: sliced,
      index: sliced.length - 1,
      assets,
      nextAssetSeq,
    });
  },

  undo: () => {
    const state = get();
    if (state.index <= 0) return null;
    const nextIndex = state.index - 1;
    set({ index: nextIndex });
    return resolveAssetPlaceholders(state.snapshots[nextIndex], state.assets);
  },

  redo: () => {
    const state = get();
    if (state.index < 0 || state.index >= state.snapshots.length - 1) return null;
    const nextIndex = state.index + 1;
    set({ index: nextIndex });
    return resolveAssetPlaceholders(state.snapshots[nextIndex], state.assets);
  },

  clearHistory: () => {
    set({
      snapshots: [],
      index: -1,
      assets: {},
      nextAssetSeq: 1,
    });
  },
}));
