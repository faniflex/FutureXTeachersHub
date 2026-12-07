import { describe, expect, it } from 'vitest';
import { resolveSafeInsertionPoint } from '@/services/domInsertion';

describe('domInsertion', () => {
  it('inserts immediately after the target paragraph, before remaining siblings', () => {
    const doc = new DOMParser().parseFromString(
      '<html><body><section><p id="p1">Hello <strong>world</strong></p><p id="p2">Next</p><p id="p3">End</p></section></body></html>',
      'text/html',
    );
    const strong = doc.querySelector('strong');
    const point = resolveSafeInsertionPoint(doc, strong);

    expect(point).not.toBeNull();
    expect(point?.parent.tagName).toBe('SECTION');
    expect((point?.before as Element)?.id).toBe('p2');
  });

  it('inserts right inside the clicked <li> instead of jumping after all list items', () => {
    const doc = new DOMParser().parseFromString(
      '<html><body><div id="wrap"><ul><li id="item1">Rule 1</li><li id="item2">Rule 2</li></ul><p id="after">After</p></div></body></html>',
      'text/html',
    );
    const li = doc.getElementById('item1');
    const point = resolveSafeInsertionPoint(doc, li);

    expect(point?.parent.id).toBe('item1');
    expect(point?.before).toBeNull();
  });

  it('inserts inside the clicked <td> rather than jumping past the entire table', () => {
    const doc = new DOMParser().parseFromString(
      '<html><body><main><table><tbody><tr><td id="cell1">42</td><td id="cell2">99</td></tr></tbody></table><p id="next">Done</p></main></body></html>',
      'text/html',
    );
    const td = doc.getElementById('cell1');
    const point = resolveSafeInsertionPoint(doc, td);

    expect(point?.parent.id).toBe('cell1');
    expect(point?.before).toBeNull();
  });
});
