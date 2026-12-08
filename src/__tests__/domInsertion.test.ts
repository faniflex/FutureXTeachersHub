import { describe, expect, it } from 'vitest';
import {
  insertNodeAtPoint,
  resolveSafeInsertionPoint,
} from '@/services/domInsertion';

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

  it('inserts media right inside the clicked <li> instead of jumping after all list items', () => {
    const doc = new DOMParser().parseFromString(
      '<html><body><div id="wrap"><ul><li id="item1">Rule 1</li><li id="item2">Rule 2</li></ul><p id="after">After</p></div></body></html>',
      'text/html',
    );
    const li = doc.getElementById('item1');
    const point = resolveSafeInsertionPoint(doc, li);

    expect(point?.parent.id).toBe('item1');
    expect(point?.before).toBeNull();
  });

  it('lifts text blocks clicked from inside a list item to immediately after the enclosing list', () => {
    const doc = new DOMParser().parseFromString(
      '<html><body><div id="wrap"><ul id="list1"><li id="item1">Rule 1</li><li id="item2"><p id="innerP">Rule 2</p></li></ul><p id="after">After</p></div></body></html>',
      'text/html',
    );
    const li = doc.getElementById('item1');
    const pointFromLi = resolveSafeInsertionPoint(doc, li, {
      liftOutOfList: true,
    });
    expect(pointFromLi?.parent.id).toBe('wrap');
    expect((pointFromLi?.before as Element)?.id).toBe('after');

    const innerP = doc.getElementById('innerP');
    const pointFromInnerP = resolveSafeInsertionPoint(doc, innerP, {
      liftOutOfList: true,
    });
    expect(pointFromInnerP?.parent.id).toBe('wrap');
    expect((pointFromInnerP?.before as Element)?.id).toBe('after');
  });

  it('keeps blocks inside table cells (<td>, <th>, <caption>) even with liftOutOfList', () => {
    const doc = new DOMParser().parseFromString(
      '<html><body><main><table><caption id="cap1">Table Title</caption><thead><tr><th id="th1">Col</th></tr></thead><tbody><tr><td id="cell1">42</td><td id="cell2"><ul><li id="cellLi">Nested</li></ul></td></tr></tbody></table><p id="next">Done</p></main></body></html>',
      'text/html',
    );

    const tdPoint = resolveSafeInsertionPoint(doc, doc.getElementById('cell1'), {
      liftOutOfList: true,
    });
    expect(tdPoint?.parent.id).toBe('cell1');
    expect(tdPoint?.before).toBeNull();

    const thPoint = resolveSafeInsertionPoint(doc, doc.getElementById('th1'), {
      liftOutOfList: true,
    });
    expect(thPoint?.parent.id).toBe('th1');
    expect(thPoint?.before).toBeNull();

    const captionPoint = resolveSafeInsertionPoint(
      doc,
      doc.getElementById('cap1'),
      { liftOutOfList: true },
    );
    expect(captionPoint?.parent.id).toBe('cap1');
    expect(captionPoint?.before).toBeNull();

    const cellLiPoint = resolveSafeInsertionPoint(
      doc,
      doc.getElementById('cellLi'),
      { liftOutOfList: true },
    );
    expect(cellLiPoint?.parent.id).toBe('cell2');
    expect(cellLiPoint?.before).toBeNull();
  });

  it('inserts node right at the resolved point via insertNodeAtPoint', () => {
    const doc = new DOMParser().parseFromString(
      '<html><body><p id="p1">One</p><p id="p2">Two</p></body></html>',
      'text/html',
    );
    const point = resolveSafeInsertionPoint(doc, doc.getElementById('p1'), {
      liftOutOfList: true,
    });
    const h2 = doc.createElement('h2');
    h2.id = 'inserted';
    expect(insertNodeAtPoint(point, h2)).toBe(true);
    expect(Array.from(doc.body.children).map((el) => el.id)).toEqual([
      'p1',
      'inserted',
      'p2',
    ]);
  });
});
