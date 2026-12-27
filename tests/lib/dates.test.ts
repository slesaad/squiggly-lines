import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, formatMonth } from '../../src/lib/dates.ts';

test('frontmatter dates keep their day in every time zone', () => {
  assert.equal(formatDate(new Date('2021-10-12')), 'October 12, 2021');
  assert.equal(formatMonth(new Date('2026-12-01')), 'December 2026');
});

test('ISO strings work too', () => {
  assert.equal(formatDate('2026-12-27T00:00:00.000Z'), 'December 27, 2026');
});
