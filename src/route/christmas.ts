import raw from '../../data/route2-log.json';
import prices from '../../data/route2-plan.json';
import { CHRISTMAS_SKILLS, type RouteLog, type Skill } from './log';
import type { Break, Levels, RouteView, Step } from './model';

export const log: RouteLog = raw as unknown as RouteLog;
export const scoreUrl = 'https://rs-sdk.maxbittker.com/hiscores/player/cairn_xmas?profile=main';
export const finish = log.hiscore.overall;
const starts = log.sessions.filter(s => !s.start).map(s =>
  log.sessions.filter(x => x.run < s.run).reduce((n, x) => n + x.end - x.start, 0));
const ordinal = (r: number, t: number) => starts[r]! + t;
const stamps = log.hiscore.skills.map(s => ({ skill: s.skill, tick: s.ticks }));
const anchors = [{ at: 1, tick: 0 }, ...stamps.map(s => {
  const matches = log.levels.filter(([k,l]) => k === s.skill && l === 99);
  if (matches.length !== 1) throw Error('Expected one runner stamp per skill');
  return { at: ordinal(matches[0]![2], matches[0]![3]), tick: s.tick };
})];
export const brackets = anchors.slice(1).map((b,i) => {
  const a = anchors[i]!;
  const logged = b.at - a.at;
  const unknown = b.tick - a.tick - logged;
  if (logged < 0 || unknown < 0) throw Error('Inconsistent scored tick anchors');
  return { a,b,logged,unknown };
});
export const bounds = (at: number): readonly [number,number] => {
  if (at <= 1) return [0,0];
  const g = brackets.find(g => at <= g.b.at);
  if (!g) return [finish,finish];
  if (at === g.b.at) return [g.b.tick,g.b.tick];
  const low = g.a.tick + at - g.a.at;
  return [low,low + g.unknown];
};
const levelsAt = (tick: number): Levels => {
  const out = Object.fromEntries(CHRISTMAS_SKILLS.map(s => [s,s === 'Hitpoints' ? 10 : 1])) as Record<Skill,number>;
  for (const [s,l,r,t] of log.levels) if (l < 99 && bounds(ordinal(r,t))[1] <= tick) out[s] = Math.max(out[s],l);
  for (const s of stamps) if (s.tick <= tick) out[s.skill] = 99;
  return out;
};
const specs = [
  ['fire','Fire, rings and the first altar','S00','S00 S01 T01-02 S02 T02-03 S03 S04 T04-05 S05 T05-06 S06 T06-07'],
  ['wood','Willows and bones','woodcutting:normal','S07 T07a S25b T07-08'],
  ['mine','Plague City and iron','S08:B','S08 T08-09 S09 T09-10'],
  ['quests','From Tree Gnome Village to the cannon','S10b:A','S10a S10b T10-11 S11a S11b T11-12 S12 T12-13 S13 T13-14 S14 T14-15'],
  ['ape','Monkey Madness and the Mage Arena','S15:A','S15 T15-16 S16 T16-18'],
  ['knights','Ardougne knights','thieving:knights','S18 T18-19'],
  ['altar','The fishing quests and the altar','S19:B','S19 T19-20 S20 T20-21 S21 T21-22'],
  ['fish','Fly fishing','fishing:fly','S22 T22-23'],
  ['supplies','Guild quests and bank skills','S23:B','S23 T23-24 S24 S24_legs T24-25 S25a S25d S25e S25c T25-26'],
  ['dragon','Dragon Slayer','S26:B','S26'],
  ['slayer','Slayer with Vannaka','S28s:bank-empty',''],
  ['agility','Agility at the Wilderness course','S28s:agility-kit',''],
] as const;
/** Footage from data/clips.json by step, at most two a step. */
const clips: Partial<Record<(typeof specs)[number][0], readonly string[]>> = {
  fire:['xmas-fires'], mine:['xmas-iron'], quests:['xmas-cannon'], ape:['xmas-kolodion'], knights:['xmas-knights'],
  altar:['xmas-altar'], dragon:['xmas-elvarg'], slayer:['xmas-dragons'], agility:['xmas-logout-refused','xmas-agility99'],
};
const runnerStarts = specs.map(([, , prefix]) => {
  const row = log.steps.find(s => s.label.startsWith(prefix));
  if (!row) throw Error('Missing step start: ' + prefix);
  return prefix === 'S00' ? 1 : ordinal(row.run,row.start);
});
const stops = ['A supply hand-off stalled.','Slayer paused with low Prayer.','Another player was cutting the same vines.'];
const breaks: Break[] = starts.slice(1).map((at,i) => {
  const from = Date.parse(log.sessions.filter(s => s.run === i).at(-1)!.endAt);
  const to = Date.parse(log.sessions.find(s => s.run === i + 1)!.startAt);
  return { index:i,tick:bounds(at)[1],tickBounds:bounds(at),from,to,parts:[{kind:'out',from,to,logins:[]}],
    logins:[],loginTicks:0,unassigned:0,story:'',label:stops[i] ?? 'A watcher triggered a logout when another player approached.' };
});
export const steps: Step[] = specs.map(([id,title,prefix,ids],index) => {
  const first = runnerStarts[index]!;
  const last = runnerStarts[index+1] ?? anchors.at(-1)!.at;
  const startBounds = bounds(first), endBounds = bounds(last);
  const start = startBounds[1], end = endBounds[1];
  const rows = ids ? ids.split(' ').map(id => {
    const row = prices.rows.find(r => r.id === id.replace('_',' '));
    if (!row) throw Error('Missing launch price: ' + id);
    return row;
  }) : [];
  const excludedLeg = id === 'dragon' ? log.steps.find(s => s.label.startsWith('T26-28')) : undefined;
  const comparisonTicks = excludedLeg ? last-first-(excludedLeg.end-excludedLeg.start) : undefined;
  const delta = id === 'supplies' ? -44.3 : id === 'dragon' ? -117.8 : 0;
  const planned = rows.length ? Math.round((rows.reduce((n,r) => n+r.expected+r.scenario.reduce((m,x)=>m+x.ticks,0),0)+delta)*10)/10 : id === 'slayer' ? 62185 : 3823;
  const stretch = index < 5 ? {id:'start', numeral:'I', title:'Quests and early levels'} :
    index < 10 ? {id:'middle', numeral:'II', title:'The road to combat'} : {id:'finish', numeral:'III', title:'Slayer and the finish'};
  const trains = [...new Set(log.levels.filter(([, , r,t]) => ordinal(r,t)>first && ordinal(r,t)<=last).map(([s]) => s))];
  return { spec:{id,title,from:{run:0,label:prefix},rows:rows.map(r=>r.id),stretch:stretch.id,trains,tricks:id === 'wood' ? ['knife-reset','bury-in-knife-loop'] : id === 'mine' || id === 'fish' ? ['knife-reset'] : [],clips:clips[id] ?? []},
    index,stretch,start,end,startBounds,endBounds,took:last-first,planned,rows,actualLabel:'Logged',comparisonTicks,
    comparison:rows.length ? undefined : 'Rehearsal', composition:{session:last-first,login:0,unassigned:0},
    levelsFrom:levelsAt(start),levelsTo:levelsAt(end),nineties:stamps.filter(s=>s.tick>start&&s.tick<=end),
    breaks:breaks.filter((_,i)=>starts[i+1]!>first&&starts[i+1]!<=last),relogs:[] };
});
const stepAt = (tick: number) => steps.find(s=>tick<s.end) ?? steps.at(-1)!;
export const christmasRoute: RouteView = {
  tickMs:log.tickMs,finish,record:117250,stamps,steps,breaks,levelsAt,stepAt,
  segments:brackets.map(({a,b,unknown})=>({kind:unknown ? 'unassigned' : 'session',from:a.tick,to:b.tick})),
  justReached:(tick)=>stamps.findLast(s=>s.tick<=tick&&s.tick>=stepAt(tick).start)?.skill,
};
