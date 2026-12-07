import type {
  IframeToParentMessage,
  ParentCommand,
  ParentToIframeMessage,
} from '@/types/messages';
import { isValidIframeMessage } from '@/types/messages';

export function createSessionToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `vhe_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export interface IframeBridgeConnection {
  send: (msg: ParentCommand) => void;
  destroy: () => void;
}

/**
 * Establishes a race-free MessageChannel connection with the sandboxed iframe.
 * Waits for the loaded srcDoc's VHE_BRIDGE_HELLO signal (never firing prematurely
 * against the initial about:blank window before srcDoc mounts).
 */
export function connectIframeBridge(
  iframe: HTMLIFrameElement,
  token: string,
  onMessage: (message: IframeToParentMessage) => void,
): IframeBridgeConnection {
  const channel = new MessageChannel();
  let connected = false;
  let destroyed = false;
  const queue: ParentToIframeMessage[] = [];

  channel.port1.onmessage = (event: MessageEvent) => {
    if (destroyed) return;
    if (!isValidIframeMessage(event.data, token)) return;
    onMessage(event.data);
  };

  channel.port1.start();

  const completeHandshake = () => {
    if (destroyed || connected) return;
    const win = iframe.contentWindow;
    if (!win) return;
    try {
      win.postMessage({ type: 'VHE_INIT_PORT', token }, '*', [channel.port2]);
      connected = true;
      window.removeEventListener('message', onWindowHello);
      while (queue.length > 0) {
        const queued = queue.shift();
        if (queued) channel.port1.postMessage(queued);
      }
    } catch {
      // Wait for next signal if window wasn't ready
    }
  };

  const onWindowHello = (event: MessageEvent) => {
    if (destroyed || connected) return;
    if (event.source !== iframe.contentWindow) return;
    const data = event.data as Record<string, unknown> | null;
    if (!data || data.type !== 'VHE_BRIDGE_HELLO' || data.token !== token) {
      return;
    }
    completeHandshake();
  };

  const handleLoad = () => {
    // Fallback if bridge script already ran before listener attached
    if (!connected) {
      completeHandshake();
    }
  };

  window.addEventListener('message', onWindowHello);
  iframe.addEventListener('load', handleLoad);

  return {
    send(msg) {
      if (destroyed) return;
      const fullMsg = { ...msg, token } as ParentToIframeMessage;
      if (!connected) {
        queue.push(fullMsg);
        return;
      }
      channel.port1.postMessage(fullMsg);
    },
    destroy() {
      destroyed = true;
      window.removeEventListener('message', onWindowHello);
      iframe.removeEventListener('load', handleLoad);
      channel.port1.onmessage = null;
      channel.port1.close();
      if (!connected) {
        channel.port2.close();
      }
    },
  };
}
