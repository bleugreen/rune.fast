import { useMemo } from 'react';
import { timeline } from '../data/timeline';
import { parseUtc } from '../lib/time';
import { route } from '../route/data';
import { finishWords, opening, WORDS, type OpeningFacts } from '../route/prose';
import { RouteArticle } from './RouteArticle';
import { story } from '../story/story';
import { storySections } from '../story/sections';
import { TicksLadder } from '../story/TicksLadder';
import type { Timeline } from '../data/types';
import styles from './RoutePage.module.css';

/** The operator's line the opening quotes, as the timeline keeps it. */
const QUOTED = 'wall clock is free, ticks are not';

/** The planned logout between the altar and the river: the one break with no stop behind it. */
const PLANNED_BREAKS: ReadonlySet<number> = new Set([5]);

export function openingFacts(t: Timeline): OpeningFacts {
  const a5 = t.attempts.find((a) => a.id === 'A5')!;
  const quote = a5.events.find((e) => e.quote?.includes(QUOTED));
  const last99 = a5.events.find((e) => e.type === 'result' && e.title.includes('all 19 skills 99'));
  if (!quote || !last99) throw new Error('The timeline no longer holds the opening’s quote or the last 99');
  return { name: a5.name, start: parseUtc(a5.start.utc), last99: parseUtc(last99.utc), quote: QUOTED };
}

export function RoutePage() {
  const facts = useMemo(() => openingFacts(timeline), []);
  const storyTitles = useMemo(() => new Map(storySections(story).map((s) => [s.id, s.title])), []);
  return (
    <RouteArticle
      route={route}
      title="The route"
      dek={`${facts.name} step by step, on the clock the hiscore keeps.`}
      opening={opening(route, facts)}
      words={WORDS}
      storyTitles={storyTitles}
      plannedBreaks={PLANNED_BREAKS}
      finish={finishWords(route)}
      finishDetail={
        <figure className={styles.record}>
          <TicksLadder record={{ label: 'The previous record', ticks: route.record }} run={{ label: facts.name, ticks: route.finish }} />
        </figure>
      }
    />
  );
}
