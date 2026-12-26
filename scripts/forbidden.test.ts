import { expect, test } from 'bun:test';
import { findForbidden } from './forbidden';

test('the public leaderboard name is the only fleet identifier allowed', () => {
  const account = 'cairn_xmas';
  expect(findForbidden(`Player: ${account}.`)).toBeUndefined();
  expect(findForbidden(`/hiscores/player/${account}?profile=main`)).toBeUndefined();
  for (const value of [`${account}1`, `${account}_1`, `${account}A`, account.slice(0, -1)]) {
    expect(findForbidden(value)?.what).toBe('fleet helper or test account');
  }
  expect(findForbidden(`${account} ${account}1`)?.index).toBe(account.length + 1);
});
