import { expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ChristmasRoutePage } from '../pages/ChristmasRoutePage';
import { bounds, brackets, christmasRoute as route, finish, steps } from './christmas';

test('marks all twenty official 99s on the scored clock', () => {
  const official = {
    Firemaking:817, Prayer:3504, Woodcutting:4648, Mining:8491, Attack:11468, Magic:18136,
    Fletching:18786, Thieving:20029, Runecraft:23038, Fishing:25224, Smithing:27026, Crafting:27246,
    Herblore:27389, Cooking:27467, Strength:28738, Defence:29573, Hitpoints:31794, Ranged:49138,
    Slayer:95272, Agility:99854,
  };
  expect(Object.fromEntries(route.stamps.map(s => [s.skill, s.tick]))).toEqual(official);
  expect(finish).toBe(99854);
  for (const s of route.stamps) {
    expect(route.levelsAt(s.tick - 1)[s.skill]).toBeLessThan(99);
    expect(route.levelsAt(s.tick)[s.skill]).toBe(99);
  }
});

test('accounts for the clock without assigning residual ticks to a step', () => {
  expect(brackets.reduce((n, b) => n+b.logged+b.unknown,0)).toBe(finish);
  expect(brackets.reduce((n, b) => n+b.unknown,0)).toBe(66);
  for (const b of brackets) expect(bounds(b.b.at)).toEqual([b.b.tick,b.b.tick]);
  expect(steps.reduce((n,s)=>n+s.took,0)).toBe(finish-66);
  expect(steps[0]!.start).toBe(0);
  expect(steps.at(-1)!.end).toBe(finish);
  steps.slice(1).forEach((s,i)=>expect(s.startBounds).toEqual(steps[i]!.endBounds!));
  const rows = steps.flatMap(s=>s.spec.rows);
  expect(rows.length).toBe(new Set(rows).size);
  expect(steps.find(s=>s.spec.id==='slayer')!.took).toBeGreaterThan((finish-35787)/2);
});

test('prices the body altar and knight top-ups, and compares Dragon Slayer without its outbound leg', () => {
  const step = (id: string) => steps.find(s => s.spec.id === id)!;
  expect(step('altar').planned).toBe(2144.5);
  expect(step('knights').planned).toBe(2126);
  expect(step('dragon').planned).toBe(1210.8);
  expect(step('dragon').comparisonTicks).toBe(1217);
  expect(step('dragon').took - step('dragon').comparisonTicks!).toBe(117);
});

test('draws all nine logout holds within their scored ranges', () => {
  const html = renderToStaticMarkup(h(MemoryRouter, {initialEntries:['/xmas']}, h(ChristmasRoutePage)));
  const holds = [...html.matchAll(/data-from="(\d+)" data-to="\1"/g)].map(m => Number(m[1]));
  expect(holds).toEqual(route.breaks.map(b => b.tick));
  expect(holds).toHaveLength(9);
  expect(holds[1]).toBeLessThan(29573);
  for (const b of route.breaks) {
    expect(b.tick).toBeGreaterThanOrEqual(b.tickBounds![0]);
    expect(b.tick).toBeLessThanOrEqual(b.tickBounds![1]);
  }
});
