import { expect, test } from 'bun:test';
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
  expect(brackets.reduce((n, b) => n+b.unknown,0)).toBe(65);
  for (const b of brackets) expect(bounds(b.b.at)).toEqual([b.b.tick,b.b.tick]);
  expect(steps.reduce((n,s)=>n+s.took,0)).toBe(finish-65);
  expect(steps[0]!.start).toBe(0);
  expect(steps.at(-1)!.end).toBe(finish);
  steps.slice(1).forEach((s,i)=>expect(s.startBounds).toEqual(steps[i]!.endBounds!));
  const rows = steps.flatMap(s=>s.spec.rows);
  expect(rows.length).toBe(new Set(rows).size);
  expect(steps.find(s=>s.spec.id==='slayer')!.took).toBeGreaterThan((finish-35787)/2);
});
