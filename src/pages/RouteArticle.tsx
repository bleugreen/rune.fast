import { useMemo, type ReactNode } from 'react';
import { MAX_LEVEL } from '../route/log';
import type { RouteView } from '../route/model';
import type { StepWords } from '../route/prose';
import { Rail, Strip } from '../route/Rail';
import { StepSection } from '../route/StepSection';
import { ClockContext, ReadingClock } from '../route/useReadingTick';
import styles from './RoutePage.module.css';

interface RouteArticleProps<R extends RouteView> {
  route: R;
  title: string;
  dek: string;
  opening: readonly ReactNode[];
  afterOpening?: ReactNode;
  words: Readonly<Record<string, StepWords<R>>>;
  storyTitles?: ReadonlyMap<string, string>;
  plannedBreaks?: ReadonlySet<number>;
  finish: ReactNode;
  finishDetail?: ReactNode;
}

export function RouteArticle<R extends RouteView>({
  route, title, dek, opening, afterOpening, words, storyTitles, plannedBreaks, finish, finishDetail,
}: RouteArticleProps<R>) {
  const clock = useMemo(() => new ReadingClock(route.finish), [route]);

  return (
    <ClockContext.Provider value={clock}>
      <article className={styles.page}>
        <div className={styles.stripCol}>
          <Strip route={route} />
        </div>
        <div className={styles.grid}>
          <div className={styles.flow}>
            <header className={styles.head}>
              <h1 className={styles.title}>{title}</h1>
              <p className={styles.dek}>{dek}</p>
              {opening.map((text, i) => (
                <p key={i} className={styles.prose}>
                  {text}
                </p>
              ))}
              {afterOpening}
            </header>

            {route.steps.map((s) => (
              <StepSection
                key={s.spec.id}
                step={s}
                route={route}
                words={words[s.spec.id]!}
                storyTitles={storyTitles}
                planned={plannedBreaks}
              />
            ))}

            <section className={styles.finish} aria-labelledby="finish-title">
              <p className={styles.kicker}>The finish</p>
              <h2 id="finish-title" className={styles.finishTitle}>
                {`${route.stamps.at(-1)!.skill} ${MAX_LEVEL}, and the record`}
              </h2>
              <p className={styles.prose}>{finish}</p>
              {finishDetail}
            </section>
          </div>
          <aside className={styles.railCol} aria-label="Where the run is">
            <Rail route={route} />
          </aside>
        </div>
      </article>
    </ClockContext.Provider>
  );
}
