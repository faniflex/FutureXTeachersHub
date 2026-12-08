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

  it('inserts immediately after <table> for table cells (<td>, <th>, <caption>, <tr>)', () => {
    const doc = new DOMParser().parseFromString(
      '<html><body><main id="m"><table id="tbl"><caption id="cap1">Table Title</caption><thead><tr><th id="th1">Col</th></tr></thead><tbody><tr><td id="cell1">42</td></tr></tbody></table><p id="next">Done</p></main></body></html>',
      'text/html',
    );

    for (const id of ['cell1', 'th1', 'cap1']) {
      const point = resolveSafeInsertionPoint(doc, doc.getElementById(id), {
        liftOutOfList: true,
      });
      expect(point?.parent.id).toBe('m');
      expect((point?.before as Element)?.id).toBe('next');
    }
  });

  it('handles definition lists (dl/dt/dd) properly', () => {
    const doc = new DOMParser().parseFromString(
      '<html><body><main id="m"><dl id="dl1"><dt id="dt1">Term</dt><dd id="dd1">Def</dd></dl><p id="after">After</p></main></body></html>',
      'text/html',
    );

    const ddPoint = resolveSafeInsertionPoint(doc, doc.getElementById('dd1'));
    expect(ddPoint?.parent.id).toBe('dd1');
    expect(ddPoint?.before).toBeNull();

    const dtPoint = resolveSafeInsertionPoint(doc, doc.getElementById('dt1'));
    expect(dtPoint?.parent.id).toBe('m');
    expect((dtPoint?.before as Element)?.id).toBe('after');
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
