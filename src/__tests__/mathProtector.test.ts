import { describe, expect, it } from 'vitest';
import {
  isInsideMathContainer,
  protectRawMathInElement,
  unprotectRawMathInElement,
} from '@/iframe/mathProtector';

describe('mathProtector', () => {
  it('wraps inline and display LaTeX delimiters in non-editable atomic spans and unwraps cleanly', () => {
    const doc = new DOMParser().parseFromString(
      '<p id="target">Price is \\$5, energy is $E = mc^2$, and integral is \\(\\int_0^1 x\\,dx\\) plus $$a^2+b^2=c^2$$.</p>',
      'text/html',
    );
    const p = doc.getElementById('target')!;
    const original = p.innerHTML;

    const count = protectRawMathInElement(p);
    expect(count).toBe(3);

    const protectedSpans = p.querySelectorAll('span[data-vhe-math-raw="true"]');
    expect(protectedSpans).toHaveLength(3);
    expect(protectedSpans[0].getAttribute('contenteditable')).toBe('false');
    expect(protectedSpans[0].textContent).toBe('$E = mc^2$');
    expect(protectedSpans[1].textContent).toBe('\\(\\int_0^1 x\\,dx\\)');
    expect(protectedSpans[2].textContent).toBe('$$a^2+b^2=c^2$$');
    expect(isInsideMathContainer(protectedSpans[0].firstChild)).toBe(true);

    unprotectRawMathInElement(p);
    expect(p.querySelectorAll('span[data-vhe-math-raw]')).toHaveLength(0);
    expect(p.innerHTML).toBe(original);
  });

  it('skips code blocks and marks mjx-container non-editable', () => {
    const doc = new DOMParser().parseFromString(
      '<div id="box"><code>$not_math$</code> <mjx-container>x</mjx-container></div>',
      'text/html',
    );
    const box = doc.getElementById('box')!;
    const count = protectRawMathInElement(box);

    expect(count).toBe(0);
    expect(box.querySelector('mjx-container')?.getAttribute('contenteditable')).toBe('false');
  });
});
