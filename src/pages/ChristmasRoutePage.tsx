import { clipById } from '../clips/registry';
import { fmtInt } from '../lib/numbers';
import { parseUtc } from '../lib/time';
import { christmasRoute, scoreUrl, brackets, finish } from '../route/christmas';
import type { RouteView, Step } from '../route/model';
import type { Block, StepWords } from '../route/prose';
import { RouteArticle } from './RouteArticle';
import figure from './CostPage.module.css';
import styles from './RoutePage.module.css';

const copy: Record<string, string> = {
  fire: 'The first hand-off supplied the magic kit for Wind Strike at the chicken coop. The character lit a line of fires at Lumbridge, then enchanted rings. Doric’s quest and the runecrafting unlock came before the route left Falador.',
  wood: 'The character moved from normal trees to oaks and willows. Bone deliveries let it train Prayer alongside the cutting; this stretch also put Smithing experience on the board before the later bank work.',
  mine: 'Plague City opened the way to the Ardougne mining band. The character mined iron to 99 before leaving for the gnome quests.',
  quests: 'Tree Gnome Village and The Grand Tree opened the route to Ape Atoll. Fight Arena gave Thieving experience before the knights, and Dwarf Cannon unlocked the cannon before the combat stretches.',
  ape: 'The character followed the Monkey Madness disguise and greegree sequence, then went to the Mage Arena to unlock Charge for the spellcasting at the knights.',
  knights: 'At the Ardougne knights, the character pickpocketed for Thieving while training Magic. A stalled supply hand-off split this stretch across two logins. Fletching continued after the restart.',
  altar: 'Sea Slug and Fishing Contest supplied Fishing experience before the river. The character finished Runecraft at the body altar before leaving for Lumbridge. Runecraft alone took 2,255 logged ticks, including 696 before the main training block. The log does not explain all of the difference from the plan.',
  fish: 'The character fly-fished from level 78 to 99. That finished Fishing before the short cooking quest and the bank work, which needed their own supplies.',
  supplies: 'Cook’s Assistant, the dye errands and Druidic Ritual went ahead of the bank skills. The character made progress in Smithing, Crafting and Herblore, then resumed for Cooking. A charged amulet of glory covered the trip to Draynor. The Crafting log records four kinds of gems; the launch price is for the diamond batch, not the leather-body allowance.',
  dragon: 'The character worked through the map pieces and sailed to Elvarg. That closed the quest stretch before the bank was cleared and the Slayer kit came in. The plan’s travel price includes the two glory teleports. The logged bar covers the quest alone; the step’s clock also includes the 117-tick trip to Edgeville afterward.',
  slayer: 'Vannaka assigned the tasks and the character used an Abyssal whip. The opening stopped with low Prayer; later, another player cut the same vines and the run stopped again. Slayer reached 99 before the character left for its last course.',
  agility: 'Agility was the only skill left below 99. The character ran the Wilderness course in short visits. A watcher logged it out when another player came near, and it resumed when the course was clear. Agility reached 99 at 3:43 PM, and the account logged out without a death.',
};

const techniques: Record<string, string> = {
  fire: 'A line of fires, followed by ring enchants at its end.',
  wood: 'Use a knife on a log to bring the next woodcutting roll forward, and bury bones in the same loop.',
  mine: 'Between iron rolls, use a knife on a log to bring the next mining roll forward.',
  quests: 'Take the spirit tree from Tree Gnome Village and use hand-offs between quests.',
  ape: 'Use the greegree disguise on Ape Atoll, then unlock Charge at the Mage Arena.',
  knights: 'Pickpocket and cast on the knights in the same stretch; finish the arrow work afterward.',
  altar: 'The body altar, without repeated training relogs.',
  fish: 'Between catches, use a knife on a log to bring the next fishing roll forward. Drop the fish to keep inventory space open.',
  supplies: 'A glory teleport to Draynor and separate bank batches for the production skills.',
  dragon: 'Use glory charges for the Edgeville and Draynor legs.',
  slayer: 'Vannaka tasks with an Abyssal whip.',
  agility: 'Repeat Wilderness course laps, logging out when the watcher flags an approaching player.',
};

const opening = [
  'On Christmas Day, cairn_xmas took all twenty skills to 99 and went to first place on the hiscores, in 11 hours, 5 minutes and 41 seconds. The new Slayer skill contributes most of the additional length.',
  'As before, the hiscore counts only the ticks spent logged in. This page follows them in order: what the account was doing, why it came then, and what it cost against the plan. It didn’t work alone. Helper accounts brought its supplies, and some of its gear was bought.',
  <>The <a href="/route">October route</a> used the same clock. For this run the swarm bought supplies, including bones, ore and potions. The bars compare the launch plan or a rehearsal with the runner’s logged ticks. Hatched stretches bracket {brackets.reduce((sum, b) => sum + b.unknown, 0)} scored ticks the log cannot place. The bracket shows where the discrepancy lies, not which ticks inside it are missing. The <a href={scoreUrl}>player’s hiscores</a> give the tick of each 99.</>,
];

/** The step's clips and logged-out breaks in the order they happened. */
const moments = (s: Step): Block[] => [
  ...s.spec.clips.map((clip) => ({ at: parseUtc(clipById(clip).recorded[0]), block: { clip } })),
  ...s.breaks.map((b, brk) => ({ at: b.from, block: { brk } })),
].sort((a, b) => a.at - b.at).map((m) => m.block);

const words: Record<string, StepWords<RouteView>> = Object.fromEntries(christmasRoute.steps.map(({spec})=>[spec.id,{
  body: (s: (typeof christmasRoute.steps)[number]) => {
    const first = s.startBounds!, last = s.endBounds!;
    const where = ([lo,hi]: readonly [number,number]) => lo === hi ? fmtInt(lo) : `between ${fmtInt(lo)} and ${fmtInt(hi)}`;
    return [{p: copy[spec.id]!}, ...moments(s), {p: `Technique: ${techniques[spec.id]}`}, {p: `Scored clock: starts ${where(first)}; ends ${where(last)}.`}];
  },
  sources: (s: (typeof christmasRoute.steps)[number]) => ['The scored character’s run log and the player’s official level stamps.',
    s.comparison ? 'The rehearsal with the middle full-run total of three Vannaka rehearsals, recorded before the run.' :
      'The priced run order at launch, with the run’s fishing and glory settings.'],
}]));
const purchases = [
  ['Abyssal whip', '1', '149,000,000 (exact)', '149.0M'],
  ['Amulet of glory(4)', '23', '~460,000', '~10.6M'],
  ['Prayer potion(4)', '135', '~35,000', '~4.7M'],
  ['Rune knife', '1,728', '~2,500', '~4.3M'],
  ['Coal', '~5,900', '~450', '~2.7M'],
  ['Dragon bones', '555', '4,500 (exact)', '2.5M'],
  ['Grapes', '~520', 'up to 3,500', 'up to 1.8M'],
  ['Adamantite ore', '~560', '~1,700', '~1.0M'],
  ['Uncut emerald', '242', '~2,600', '~0.6M'],
  ['Rune essence', '5,310', '45 to 50', '~0.3M'],
] as const;

function Purchases() {
  return (
    <figure className={`${figure.figure} ${styles.purchaseFigure}`}>
      <figcaption className={figure.caption}>
        <span className={figure.chartTitle} id="purchase-title">What was bought</span>
        <span className={figure.chartSub}>
          Amounts bought, not amounts used. Prices are in coins (gp), the game’s currency.
          Most unit prices are approximate; the whip and dragon bones are exact.
        </span>
      </figcaption>
      <table className={`${figure.table} ${styles.purchases}`} aria-labelledby="purchase-title">
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Amount</th>
            <th scope="col">Price each (gp)</th>
            <th scope="col">Total (gp)</th>
          </tr>
        </thead>
        <tbody>
          {purchases.map(([item, amount, price, total]) => (
            <tr key={item}>
              <th scope="row">{item}</th>
              <td>{amount}</td>
              <td>{price}</td>
              <td>{total}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={3}>Total for priced purchases</th>
            <td>~177–178M</td>
          </tr>
        </tfoot>
      </table>
      <p className={figure.note}>
        The whip cost 149.0M gp; the other priced items cost roughly 28–29M gp.
      </p>
      <p className={figure.note}>
        Also bought, with no price in the trade summary: uncut sapphires, rubies and diamonds,
        limpwurt roots, iron ore, blood, death, nature and cosmic runes, and a few iron bars.
      </p>
      <p className={figure.note}>
        Source: the swarm’s armory trade records from the Grand Exchange, 24–25 December 2026.
      </p>
    </figure>
  );
}

export function ChristmasRoutePage() {
  return <RouteArticle route={christmasRoute} title="The Christmas run"
    dek="cairn_xmas step by step, on the clock the hiscore keeps."
    opening={opening} afterOpening={<Purchases />} words={words}
    finish={<>At tick {fmtInt(finish)}, Agility became the last skill to reach 99. The <a href={scoreUrl}>official result</a> records all twenty at 99 and first place on the Maxed leaderboard.</>} />;
}
