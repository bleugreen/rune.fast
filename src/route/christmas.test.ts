import { expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ChristmasRoutePage } from '../pages/ChristmasRoutePage';
import { clipById } from '../clips/registry';
import { parseUtc } from '../lib/time';
import { bounds, brackets, christmasRoute as route, finish, log, steps } from './christmas';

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

/** The scored ticks a moment of the run can fall on, from the login it falls in. */
function ticksAt(utc: string): readonly [number, number] {
  const t = parseUtc(utc);
  const s = log.sessions.findLast(s => parseUtc(s.startAt) <= t)!;
  const before = log.sessions.filter(x => x.run < s.run).reduce((n, x) => n + x.end - x.start, 0);
  return bounds(before + s.start + (t - parseUtc(s.startAt)) / route.tickMs);
}

test('places at most two clips a step, each from inside the step', () => {
  // A login's first record is written a few ticks after it, and ticks run a little over 400 ms.
  const slack = 150;
  for (const s of steps) {
    expect(s.spec.clips.length).toBeLessThanOrEqual(2);
    for (const [from, to] of s.spec.clips.map(id => clipById(id).recorded)) {
      expect(ticksAt(from)[1]).toBeGreaterThanOrEqual(s.start - slack);
      expect(ticksAt(to)[0]).toBeLessThanOrEqual(s.end + slack);
    }
  }
});

test('sets a step’s clips among its logouts in the order they happened', () => {
  const html = renderToStaticMarkup(h(MemoryRouter, {initialEntries:['/xmas']}, h(ChristmasRoutePage)));
  const at = (id: string) => html.indexOf(`data-embed="${id}"`);
  for (const s of steps) for (const id of s.spec.clips) expect(at(id)).toBeGreaterThan(html.indexOf(`id="${s.spec.id}"`));
  const holds = [...html.matchAll(/data-from="(\d+)" data-to="\1"/g)].map(m => m.index);
  // The logout the game held back is the second on the course; the last clip follows them all.
  expect(at('xmas-logout-refused')).toBeGreaterThan(holds.at(-6)!);
  expect(at('xmas-logout-refused')).toBeLessThan(holds.at(-5)!);
  expect(at('xmas-agility99')).toBeGreaterThan(holds.at(-1)!);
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

test('explains the hatching once, where it first shows, and keeps scored bounds in the sources', () => {
  const html = renderToStaticMarkup(h(MemoryRouter, {initialEntries:['/xmas']}, h(ChristmasRoutePage)));
  expect(html.match(/hatched/g)).toHaveLength(1);
  const firstHatch = route.segments.find(s => s.kind === 'unassigned')!.from;
  const section = html.split('<section id="').find(s => s.includes('hatched'))!;
  expect(section.startsWith(`${route.stepAt(firstHatch).spec.id}"`)).toBe(true);

  const prose = html.replace(/<details[\s\S]*?<\/details>/g, '');
  for (const s of ['Scored clock:', 'The logged bar covers']) {
    expect(html).toContain(s);
    expect(prose).not.toContain(s);
  }
});
