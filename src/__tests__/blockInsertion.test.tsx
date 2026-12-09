import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorToolbar } from '@/components/editor/EditorToolbar';
import { FloatingBlockControls } from '@/components/editor/FloatingBlockControls';
import { TopNavbar } from '@/components/layout/TopNavbar';
import { MediaUploaderProvider } from '@/components/media/MediaUploader';
import { TooltipProvider } from '@/components/ui/tooltip';
import { buildBridgeScript } from '@/iframe/bridgeScript';
import { parseHtmlDocument } from '@/services/htmlParser';
import { useEditorStore } from '@/store/editorStore';
import { useHistoryStore } from '@/store/historyStore';

describe('Block insertion UI & bridge behavior', () => {
  beforeEach(() => {
    useEditorStore.getState().clearDocument();
    useEditorStore.getState().setBridgeSend(null);
    useEditorStore.getState().setFocusIframe(null);
    useHistoryStore.getState().clearHistory();
  });

  it('renders #addMenu with Paragraph, Heading, Bullet list, Quote, separator, Add image, Add audio', () => {
    const parsedDoc = parseHtmlDocument(
      '<!DOCTYPE html><html><head><title>Notes</title></head><body><p>Hello</p></body></html>',
    );
    useEditorStore.setState({
      rawSourceHtml: '<!DOCTYPE html><html><body><p>Hello</p></body></html>',
      parsedDoc,
      mode: 'edit',
      addMenuTarget: {
        blockId: 'vhe_b_1',
        tagName: 'P',
        buttonRect: { left: 100, top: 80, width: 22, height: 22, right: 122, bottom: 102 },
        openedAt: Date.now(),
      },
    });

    const sendMock = vi.fn();
    useEditorStore.getState().setBridgeSend(sendMock);

    const fakeIframe = document.createElement('iframe');
    vi.spyOn(fakeIframe, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 56,
      right: 800,
      bottom: 600,
      width: 800,
      height: 544,
      x: 0,
      y: 56,
      toJSON: () => ({}),
    });

    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb) => {
        cb(0);
        return 1;
      });

    render(
      <MediaUploaderProvider>
        <FloatingBlockControls iframeRef={{ current: fakeIframe }} />
      </MediaUploaderProvider>,
    );

    rafSpy.mockRestore();

    const menu = document.getElementById('addMenu');
    expect(menu).not.toBeNull();

    const buttons = Array.from(menu!.querySelectorAll('[data-act]'));
    expect(buttons.map((b) => b.getAttribute('data-act'))).toEqual([
      'paragraph',
      'heading',
      'list',
      'quote',
      'image',
      'audio',
    ]);
    expect(menu!.querySelector('[role="separator"]')).not.toBeNull();

    fireEvent.click(menu!.querySelector('[data-act="quote"]')!);
    expect(sendMock).toHaveBeenCalledWith({
      type: 'VHE_INSERT_BLOCK',
      targetBlockId: 'vhe_b_1',
      blockKind: 'quote',
      fromToolbar: false,
    });
  });

  it('wires EditorToolbar Heading, Text, List buttons, disables without doc, and switches Preview -> Edit on insert', () => {
    const sendMock = vi.fn();
    useEditorStore.getState().setBridgeSend(sendMock);

    const renderNav = () =>
      render(
        <TooltipProvider>
          <MediaUploaderProvider>
            <EditorToolbar
              canUndo={false}
              canRedo={false}
              onUndo={vi.fn()}
              onRedo={vi.fn()}
            />
          </MediaUploaderProvider>
        </TooltipProvider>,
      );

    const { rerender } = renderNav();

    const headingBtn = screen.getByRole('button', { name: 'Heading' });
    const textBtn = screen.getByRole('button', { name: 'Text' });
    const listBtn = screen.getByRole('button', { name: 'List' });

    expect(headingBtn).toBeDisabled();
    expect(textBtn).toBeDisabled();
    expect(listBtn).toBeDisabled();

    const parsedDoc = parseHtmlDocument(
      '<!DOCTYPE html><html><head><title>Notes</title></head><body><p>Hello</p></body></html>',
    );
    act(() => {
      useEditorStore.setState({
        rawSourceHtml: '<!DOCTYPE html><html><body><p>Hello</p></body></html>',
        parsedDoc,
        mode: 'preview',
        activeSection: 'editor',
        selectedElement: null,
      });
    });

    rerender(
      <TooltipProvider>
        <MediaUploaderProvider>
          <EditorToolbar
            canUndo={false}
            canRedo={false}
            onUndo={vi.fn()}
            onRedo={vi.fn()}
          />
        </MediaUploaderProvider>
      </TooltipProvider>,
    );

    expect(headingBtn).toBeEnabled();
    expect(textBtn).toBeEnabled();
    expect(listBtn).toBeEnabled();

    fireEvent.click(headingBtn);

    expect(useEditorStore.getState().mode).toBe('edit');
    expect(sendMock).toHaveBeenNthCalledWith(1, {
      type: 'VHE_SET_MODE',
      mode: 'edit',
    });
    expect(sendMock).toHaveBeenNthCalledWith(2, {
      type: 'VHE_INSERT_BLOCK',
      targetBlockId: null,
      blockKind: 'heading',
      fromToolbar: true,
    });

    // When a text block is selected, toolbar buttons anchor to that blockId
    sendMock.mockClear();
    act(() => {
      useEditorStore.setState({
        selectedElement: {
          kind: 'text',
          blockId: 'vhe_b_9',
          tagName: 'P',
          rect: { left: 0, top: 0, width: 100, height: 20, right: 100, bottom: 20 },
          selectionRect: null,
          hasTextSelection: false,
          formats: {
            bold: false,
            italic: false,
            underline: false,
            subscript: false,
            superscript: false,
            link: false,
            linkHref: null,
          },
          isEditing: true,
        },
      });
    });

    fireEvent.click(listBtn);
    expect(sendMock).toHaveBeenCalledWith({
      type: 'VHE_INSERT_BLOCK',
      targetBlockId: 'vhe_b_9',
      blockKind: 'list',
      fromToolbar: true,
    });
  });

  it('executes bridgeScript insertBlock immediately after anchor, lifts out of lists, inserts after table for cells, commits history, re-injects +, sets caret at start, and deletes elements via corner button', () => {
    document.body.innerHTML =
      '<p id="p1">First</p><ul id="u1"><li id="li1">Item 1</li><li id="li2">Item 2</li></ul><table id="tbl1"><tbody><tr><td id="td1">Cell</td></tr></tbody></table><p id="p2">Last</p>';

    const posted: Array<Record<string, unknown>> = [];
    const fakePort = {
      postMessage: (msg: Record<string, unknown>) => posted.push(msg),
      start: vi.fn(),
      onmessage: null as ((ev: { data: unknown }) => void) | null,
    };

    const addListenerSpy = vi.spyOn(window, 'addEventListener');
    const script = buildBridgeScript('tok-test', 'edit');
    // eslint-disable-next-line no-new-func
    new Function(script)();

    const handshakeCalls = addListenerSpy.mock.calls.filter(
      (c) => c[0] === 'message',
    );
    const onHandshake = handshakeCalls[handshakeCalls.length - 1]?.[1] as (
      ev: MessageEvent,
    ) => void;
    addListenerSpy.mockRestore();

    onHandshake({
      source: window.parent,
      data: { type: 'VHE_INIT_PORT', token: 'tok-test' },
      ports: [fakePort],
    } as unknown as MessageEvent);

    const p1 = document.getElementById('p1')!;
    const p1BlockId = p1.getAttribute('data-vhe-block-id')!;
    expect(p1BlockId).toBeTruthy();

    posted.length = 0;

    // 1. Insert heading immediately after p1
    fakePort.onmessage!({
      data: {
        type: 'VHE_INSERT_BLOCK',
        token: 'tok-test',
        targetBlockId: p1BlockId,
        blockKind: 'heading',
      },
    });

    const afterP1 = p1.nextElementSibling!;
    expect(afterP1.tagName).toBe('H2');
    expect(afterP1.getAttribute('contenteditable')).toBe('true');
    expect(afterP1.classList.contains('vhe-editing')).toBe(true);
    expect(p1.querySelector('.vhe-inline-add')).not.toBeNull();
    expect(posted.some((m) => m.type === 'VHE_DOCUMENT_COMMIT')).toBe(true);

    const sel = window.getSelection();
    expect(sel?.rangeCount).toBeGreaterThan(0);
    expect(sel?.getRangeAt(0).collapsed).toBe(true);
    expect(sel?.getRangeAt(0).startContainer).toBe(afterP1);
    expect(sel?.getRangeAt(0).startOffset).toBe(0);

    // 2. Insert bullet list from inside li1 -> inserts a new <li> immediately after li1 inside ul#u1
    const li1 = document.getElementById('li1')!;
    const li1BlockId = li1.getAttribute('data-vhe-block-id')!;
    fakePort.onmessage!({
      data: {
        type: 'VHE_INSERT_BLOCK',
        token: 'tok-test',
        targetBlockId: li1BlockId,
        blockKind: 'list',
      },
    });

    const u1 = document.getElementById('u1')!;
    const insertedLi = li1.nextElementSibling!;
    expect(insertedLi.tagName).toBe('LI');
    expect(insertedLi.parentElement).toBe(u1);
    expect(insertedLi.getAttribute('contenteditable')).toBe('true');

    // Inserting a paragraph from inside li1 -> inserts inside li1 instead of jumping to end of bullets
    fakePort.onmessage!({
      data: {
        type: 'VHE_INSERT_BLOCK',
        token: 'tok-test',
        targetBlockId: li1BlockId,
        blockKind: 'paragraph',
      },
    });
    expect(li1.lastElementChild?.tagName).toBe('P');
    expect(li1.lastElementChild?.getAttribute('contenteditable')).toBe('true');

    // 3. Insert paragraph from inside td1 -> inserts immediately after tbl1
    const td1 = document.getElementById('td1')!;
    const tbl1 = document.getElementById('tbl1')!;
    td1.setAttribute('data-vhe-block-id', 'td_anchor');
    fakePort.onmessage!({
      data: {
        type: 'VHE_INSERT_BLOCK',
        token: 'tok-test',
        targetBlockId: 'td_anchor',
        blockKind: 'paragraph',
      },
    });
    expect(tbl1.nextElementSibling?.tagName).toBe('P');
    expect(tbl1.nextElementSibling?.getAttribute('contenteditable')).toBe('true');

    // 4. Corner delete button exists and removes hovered/active element cleanly
    const delBtn = document.getElementById('vhe-block-delete-btn');
    expect(delBtn).not.toBeNull();
    posted.length = 0;
    delBtn!.click();
    expect(tbl1.nextElementSibling?.id).toBe('p2');
    expect(posted.some((m) => m.type === 'VHE_DOCUMENT_COMMIT')).toBe(true);

    // 4. Toolbar insert with no selection -> appends quote at end of body
    fakePort.onmessage!({
      data: {
        type: 'VHE_CLEAR_SELECTION',
        token: 'tok-test',
      },
    });
    fakePort.onmessage!({
      data: {
        type: 'VHE_INSERT_BLOCK',
        token: 'tok-test',
        targetBlockId: null,
        blockKind: 'quote',
        fromToolbar: true,
      },
    });
    const lastBlock = Array.from(document.body.children).filter(
      (el) => !el.hasAttribute('data-vhe-internal'),
    ).pop();
    expect(lastBlock?.tagName).toBe('BLOCKQUOTE');
    expect(lastBlock?.getAttribute('contenteditable')).toBe('true');
  });

  it('inserts immediately after target blocks inside deeply nested HTML notes (Chemistry Unit 1 style)', () => {
    document.body.innerHTML = `
      <div class="main-wrapper">
        <div class="container">
          <div class="note-container">
            <h1 id="unitH1">UNIT 1: ACID-BASE EQUILIBRIA</h1>
            <div class="highlight1" id="hl1">
              <p id="hlP">Arrhenius concept:</p>
              <ul id="hlUl">
                <li id="hlLi1">Arrhenius acid</li>
                <li id="hlLi2">Arrhenius base</li>
              </ul>
            </div>
            <div class="table-wrapper" id="tw1">
              <table id="chemTbl">
                <thead><tr><th id="chemTh">Acid</th></tr></thead>
                <tbody><tr><td id="chemTd">HCl</td></tr></tbody>
              </table>
            </div>
            <dl id="chemDl">
              <dt id="chemDt">pH</dt>
              <dd id="chemDd">Measure of acidity</dd>
            </dl>
          </div>
        </div>
      </div>
    `;

    const posted: Array<Record<string, unknown>> = [];
    const fakePort = {
      postMessage: (msg: Record<string, unknown>) => posted.push(msg),
      start: vi.fn(),
      onmessage: null as ((ev: { data: unknown }) => void) | null,
    };

    const addListenerSpy = vi.spyOn(window, 'addEventListener');
    const script = buildBridgeScript('tok-chem', 'edit');
    // eslint-disable-next-line no-new-func
    new Function(script)();

    const handshakeCalls = addListenerSpy.mock.calls.filter(
      (c) => c[0] === 'message',
    );
    const onHandshake = handshakeCalls[handshakeCalls.length - 1]?.[1] as (
      ev: MessageEvent,
    ) => void;
    addListenerSpy.mockRestore();

    onHandshake({
      source: window.parent,
      data: { type: 'VHE_INIT_PORT', token: 'tok-chem' },
      ports: [fakePort],
    } as unknown as MessageEvent);

    // Table cell <td> and <dt>/<dd> should receive inline + buttons automatically
    const chemTd = document.getElementById('chemTd')!;
    const chemDt = document.getElementById('chemDt')!;
    const chemDd = document.getElementById('chemDd')!;
    expect(chemTd.querySelector('.vhe-inline-add')).not.toBeNull();
    expect(chemDt.querySelector('.vhe-inline-add')).not.toBeNull();
    expect(chemDd.querySelector('.vhe-inline-add')).not.toBeNull();

    // Clicking + on nested <p id="hlP"> inside .highlight1 sets insertAnchor and inserts right after hlP, before hlUl
    const hlP = document.getElementById('hlP')!;
    const hlPAddBtn = hlP.querySelector('.vhe-inline-add') as HTMLButtonElement;
    hlPAddBtn.click();

    const openMenuMsg = posted.find((m) => m.type === 'VHE_OPEN_ADD_MENU');
    expect(openMenuMsg?.blockId).toBe(hlP.getAttribute('data-vhe-block-id'));

    fakePort.onmessage!({
      data: {
        type: 'VHE_INSERT_MEDIA',
        token: 'tok-chem',
        targetBlockId: null,
        mediaKind: 'image',
        dataUrl: 'data:image/png;base64,AAA',
      },
    });
    expect(hlP.nextElementSibling?.tagName).toBe('IMG');
    expect(hlP.nextElementSibling?.nextElementSibling?.id).toBe('hlUl');

    // Clicking + on <td id="chemTd"> and inserting a paragraph lifts after <table id="chemTbl"> inside .table-wrapper
    const tdAddBtn = chemTd.querySelector('.vhe-inline-add') as HTMLButtonElement;
    tdAddBtn.click();
    fakePort.onmessage!({
      data: {
        type: 'VHE_INSERT_BLOCK',
        token: 'tok-chem',
        targetBlockId: chemTd.getAttribute('data-vhe-block-id'),
        blockKind: 'paragraph',
      },
    });
    const chemTbl = document.getElementById('chemTbl')!;
    expect(chemTbl.nextElementSibling?.tagName).toBe('P');
    expect(chemTbl.parentElement?.id).toBe('tw1');

    // Body itself should still only have .main-wrapper + bridge internal elements (nothing appended to end of body)
    const nonInternalBodyChildren = Array.from(document.body.children).filter(
      (el) => !el.hasAttribute('data-vhe-internal'),
    );
    expect(nonInternalBodyChildren).toHaveLength(1);
    expect(nonInternalBodyChildren[0].className).toBe('main-wrapper');
  });

  it('renders FutureX Teachers Hub branding in TopNavbar and toggles dark mode', () => {
    render(
      <TooltipProvider>
        <MediaUploaderProvider>
          <TopNavbar />
        </MediaUploaderProvider>
      </TooltipProvider>,
    );

    expect(screen.getByText('FutureX Teachers Hub')).toBeInTheDocument();

    const themeBtn = screen.getByRole('button', {
      name: /switch to dark mode/i,
    });
    fireEvent.click(themeBtn);
    expect(useEditorStore.getState().theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
