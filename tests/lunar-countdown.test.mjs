import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getDaysUntilNextBirthday } from '../src/utils.ts';

for (const [label, year, month, day, expected] of [
  ['before the birthday', 2026, 1, 7, 1],
  ['on the birthday', 2026, 1, 8, 0],
  ['after the birthday', 2026, 1, 9, 353],
]) {
  test(label, (t) => {
    t.mock.timers.enable({apis: ['Date'], now: new Date(year, month - 1, day, 12)});
    assert.equal(getDaysUntilNextBirthday({calendarType: 'lunar', month: 11, day: 20}), expected);
  });
}
