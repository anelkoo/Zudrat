<script lang="ts">
  import { onMount } from 'svelte'
  import { CONFIG, rewardFor } from './lib/engine/config.ts'
  import { type FoeId } from './lib/engine/foes.ts'
  import { type Action, type Options, type Run, canRetire, cycleAfter, matchWinner, startRun, sweepReward } from './lib/engine/run.ts'
  import { TRICKS } from './lib/engine/tricks.ts'
  import { pocketOf } from './lib/engine/stoss.ts'
  import { euro, languageOf, textsFor } from './lib/i18n/index.ts'
  import { claimWindow } from './lib/storage/lock.ts'
  import { DEFAULTS, type GameRecord, type Settings, isBetter, loadCycle, loadRecord, loadSettings } from './lib/storage/profile.ts'
  import { type Progress, dailyFor, loadProgress, newlyOpen, noProgress, seedText, track } from './lib/storage/progress.ts'
  import { Saver } from './lib/storage/save.ts'
  import { type Slots, openSlots } from './lib/storage/slots.ts'
  import { Game, type GameEvent } from './lib/ui/game.svelte.ts'
  import { playSound } from './lib/ui/sound.ts'
  import Collection from './lib/ui/Collection.svelte'
  import Kiebitz from './lib/ui/Kiebitz.svelte'
  import Setup from './lib/ui/Setup.svelte'
  import Thing from './lib/ui/Thing.svelte'
  import Shop from './lib/ui/Shop.svelte'
  import Stats from './lib/ui/Stats.svelte'
  import Table from './lib/ui/Table.svelte'
  import Way from './lib/ui/Way.svelte'
  import Tutorial from './lib/tutorial/Tutorial.svelte'

  let screen: 'loading' | 'blocked' | 'start' | 'game' | 'options' | 'tutorial' | 'setup' | 'collection' | 'stats' = $state('loading')
  let settings: Settings = $state({ ...DEFAULTS })
  let record = $state<GameRecord | null>(null)
  let newRecord = $state(false)
  let progress: Progress = $state.raw(noProgress())
  /** As it was when the run began, to tell what has opened up since. */
  let earlier: Progress = $state.raw(noProgress())
  let game = $state.raw<Game | null>(null)
  let notice = $state<'saveBroken' | 'loadFailed' | null>(null)
  let saveFailed = $state(false)
  let askNew = $state(false)
  let slots: Slots | null = null
  /** Who has not played yet, for the next run. */
  let cycle: FoeId[] | undefined
  let saver: Saver | null = null

  let t = $derived(textsFor(settings))
  let result = $derived(game && !game.shown && !game.run.over && !game.run.shop && !game.run.way ? game.run.round.result : null)
  let opened = $derived(newlyOpen(earlier, progress))
  let over = $derived(game && !game.shown ? game.run.over : null)
  $effect(() => {
    document.documentElement.lang = languageOf(settings)
  })

  onMount(async () => {
    if (!(await claimWindow())) return void (screen = 'blocked')
    let run: Run | null = null
    try {
      slots = await openSlots()
      settings = await loadSettings(slots)
      record = await loadRecord(slots)
      cycle = await loadCycle(slots)
      progress = await loadProgress(slots)
      // the record is older than the statistics
      if (record && record.stage > progress.bestStage) progress = { ...progress, bestStage: record.stage }
      earlier = progress
      saver = new Saver(slots, (failed) => (saveFailed = failed))
      const loaded = await saver.load()
      run = loaded.run
      if (loaded.broken) notice = 'saveBroken'
    } catch {
      notice = 'loadFailed'
    }
    if (run && !run.over) open(run)
    else screen = settings.tutorialDone ? 'start' : 'tutorial'
  })

  function open(run: Run) {
    game?.destroy()
    game = new Game(run, { onChange, onEvent })
    screen = 'game'
  }

  function onEvent(event: GameEvent) {
    if (settings.sound) playSound(event)
  }

  function start(seed: number | null = null, options: Options = {}) {
    // giving up a run counts too
    if (game && !game.run.over) keepRecord(game.run)
    const run = startRun(seed ?? crypto.getRandomValues(new Int32Array(1))[0], { ...options, cycle })
    earlier = progress
    count(track(progress, null, run))
    newRecord = askNew = false
    notice = null
    onChange(run)
    open(run)
  }

  /** The same kind of run once more, a given number included. */
  function again({ mode, seed, start: pack, level }: Run) {
    start(mode === 'normal' ? null : seed, { mode, start: pack, level })
  }

  let today = $state.raw(dailyFor(new Date()))
  let daily = $derived(progress.daily?.date === today.seed ? progress.daily : null)

  function count(next: Progress) {
    if (next === progress) return
    progress = next
    slots?.put('progress', next).catch(() => (saveFailed = true))
  }

  function onChange(run: Run, before?: Run, action?: Action) {
    saver?.save(run)
    if (before) count(track(progress, before, run, action))
    if (run.over) keepRecord(run)
    if (run.mode === 'normal') keepCycle(run)
  }

  function keepCycle(run: Run) {
    const rest = cycleAfter(run)
    if (rest.length !== cycle?.length) slots?.put('cycle', rest).catch(() => (saveFailed = true))
    cycle = rest
  }

  function keepRecord(run: Run) {
    if (run.mode === 'seed' || !isBetter(run, record)) return
    record = { stage: run.stage, money: run.money }
    newRecord = true
    slots?.put('record', $state.snapshot(record)).catch(() => (saveFailed = true))
  }

  function set(change: Partial<Settings>) {
    settings = { ...settings, ...change }
    slots?.put('settings', $state.snapshot(settings)).catch(() => (saveFailed = true))
  }

  function endTutorial(completed: boolean) {
    set({ tutorialDone: true })
    if (completed && !running) start()
    else screen = 'start'
  }

  // autofocus does nothing while something else has the focus, and Enter would press that
  const focus = (button: HTMLElement) => button.focus()
  const oneOf = (lines: string[], n: number) => lines[Math.abs(n) % lines.length]
  const visit = Math.floor(Math.random() * 100)

  const running = $derived(game !== null && !game.run.over)
</script>

<!-- the app can stay open over midnight -->
<svelte:document onvisibilitychange={() => (today = dailyFor(new Date()))} />

{#if screen === 'blocked'}
  <main class="page">
    <h1>Zudrat</h1>
    <p>{t.otherWindow}</p>
    <button class="primary" onclick={() => location.reload()}>{t.reload}</button>
  </main>
{:else if screen === 'start'}
  <main class="page split">
    <div>
      <h1>Zudrat</h1>
      <p>{t.tagline}</p>
      <Kiebitz big mood="happy">{oneOf(t.quotes.hello, visit)}</Kiebitz>
    </div>
    <div>
    {#if notice}<p class="notice" role="alert">{t[notice]}</p>{/if}
    {#if running}<button class="primary" onclick={() => (screen = 'game')}>{t.resume}</button>{/if}
    <button class={{ primary: !running }} onclick={() => (screen = 'setup')}>{t.play}</button>
    <button class="daily" onclick={() => (running && !askNew ? (askNew = true) : start(today.seed, { ...today, mode: 'daily' }))}>
      {askNew ? t.newRunAsk : t.daily.title}
      <small>{askNew ? '' : daily ? t.daily.done(t.recordLine(daily.stage, euro(daily.money))) : t.daily.open}</small>
    </button>
    <div class="row three">
      <button onclick={() => (screen = 'collection')}>{t.collection.title}</button>
      <button onclick={() => (screen = 'stats')}>{t.stats.title}</button>
      <button onclick={() => (screen = 'options')}>{t.options}</button>
    </div>
    <p class="record">{record ? `${t.record}: ${t.recordLine(record.stage, euro(record.money))}` : t.noRecord}</p>
    </div>
  </main>
{:else if screen === 'setup'}
  <Setup {t} {progress} warn={running} onStart={start} onBack={() => (screen = 'start')} />
{:else if screen === 'collection'}
  <Collection {t} {progress} onBack={() => (screen = 'start')} />
{:else if screen === 'stats'}
  <Stats {t} {progress} onBack={() => (screen = 'start')} />
{:else if screen === 'options'}
  <main class="page split">
    <div>
    <h1>{t.options}</h1>
    <label class="row">
      {t.language}
      <select value={settings.language} onchange={(e) => set({ language: e.currentTarget.value as Settings['language'] })}>
        {#each ['auto', 'de', 'en'] as const as lang (lang)}<option value={lang}>{t.languages[lang]}</option>{/each}
      </select>
    </label>
    <label class="row">
      {t.dialect}
      <input type="checkbox" checked={settings.dialect} onchange={(e) => set({ dialect: e.currentTarget.checked })} />
    </label>
    <label class="row">
      {t.sound}
      <input type="checkbox" checked={settings.sound} onchange={(e) => set({ sound: e.currentTarget.checked })} />
    </label>
    </div>
    <div>
    <button onclick={() => (screen = 'tutorial')}>{t.tutorial.open}</button>
    <button class="primary" onclick={() => (screen = 'start')}>{t.back}</button>
    </div>
  </main>
{:else if screen === 'tutorial'}
  <Tutorial {t} {onEvent} onEnd={endTutorial} />
{:else if screen === 'game' && game}
  {#if game.run.shop}
    <Shop {game} {t} onMenu={() => (screen = 'start')} />
  {:else if game.run.way}
    <Way {game} {t} onMenu={() => (screen = 'start')} />
  {:else}
    <Table {game} {t} onMenu={() => (screen = 'start')} />
  {/if}
  {#if saveFailed}<p class="notice floating" role="alert">{t.saveFailed}</p>{/if}
  {#if over}
    <div class="shade">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="over-title">
        <h2 id="over-title">{over.reason === 'caught' ? t.overCaught : over.reason === 'won' ? t.overWon : t.overLost}</h2>
        <p>{over.reason === 'caught' ? t.overBy[over.by] : over.reason === 'won' ? t.overWonText : t.overLostText(t.foes[game.run.foe].name)}</p>
        <Kiebitz mood={newRecord || over.reason === 'won' ? 'happy' : over.reason === 'caught' ? 'shocked' : 'sly'}>
          {oneOf(t.quotes[over.reason === 'won' ? 'tipWon' : newRecord ? 'tipRecord' : over.reason === 'caught' ? 'tipCaught' : 'tipLost'], game.run.rng.s)}
        </Kiebitz>
        <p class="total">{t.recordLine(game.run.stage, euro(game.run.money))}</p>
        <p class="record">
          {newRecord ? t.newRecord : record ? `${t.record}: ${t.recordLine(record.stage, euro(record.money))}` : ''}
        </p>
        {#each opened.starts as id (id)}<p class="opened"><span><Thing start={id} /></span>{t.opened.start(t.starts[id].name)}</p>{/each}
        {#if opened.level}<p class="opened">{t.opened.level(opened.level)}</p>{/if}
        <h3>{t.tricksUsed}</h3>
        <ul>
          {#each TRICKS as kind (kind)}<li>{t.tricks[kind]}<strong>{game.run.used[kind]}</strong></li>{/each}
          <li>{t.setup.seed}<strong class="seed">{seedText(game.run.seed)}</strong></li>
        </ul>
        {#if game.run.mode === 'daily' && earlier.daily?.date === game.run.seed}<p class="record">{t.daily.again}</p>{/if}
        <button class="primary" {@attach focus} onclick={() => again(game!.run)}>{t.again}</button>
        <button onclick={() => (screen = 'start')}>{t.menu}</button>
      </div>
    </div>
  {:else if result}
    <div class="shade">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="round-title">
        <h2 id="round-title">{result.winner === 0 ? t.roundWon : t.roundLost}</h2>
        <p>{result.reason === 'target' && result.winner === 1 ? t.targetLost(game.run.round.mods.foeTarget) : result.reason === 'target' ? t.reached(game.run.round.mods.target) : t.reason[result.reason]}</p>
        <p class="total">
          {t.gamePoints(result.points)}, {euro(result.money!, true)}
        </p>
        <p>{t.match} {game.run.match[0]} : {game.run.match[1]}</p>
        {#if matchWinner(game.run) === 0}
          {#if rewardFor(game.run.stage)}<p>{t.bossBeaten(euro(rewardFor(game.run.stage)))}</p>{/if}
          {#if sweepReward(game.run)}<p>{t.sweep(euro(sweepReward(game.run)))}</p>{/if}
          {#if (rewardFor(game.run.stage) || !game.run.match[1]) && game.run.stoss.length < pocketOf(game.run)}<p>{t.stossWon}</p>{/if}
          {#if game.run.bet}<p>{t.places.bet.name}: {euro(CONFIG.betReward, true)}</p>{/if}
          {#if canRetire(game.run)}
            <h3>{t.won.title}</h3>
            <p>{t.won.text}</p>
            <button onclick={() => game!.act({ type: 'retire' })}>{t.won.retire}</button>
          {:else}<p>{t.matchWon(game.run.stage + 1)}</p>{/if}
        {/if}
        <button class="primary" {@attach focus} onclick={() => game!.act({ type: 'next' })}>{canRetire(game.run) ? t.won.on : t.next}</button>
      </div>
    </div>
  {/if}
{/if}

<style>
  .page {
    height: 100%;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: safe center;
    gap: 12px;
    padding: 24px;
    text-align: center;
  }
  .page button:not(.three > *) {
    width: min(100%, 300px);
  }
  .split > div {
    display: contents;
  }
  h1 {
    margin: 0;
    font: 700 44px/1.1 var(--display);
  }
  h2,
  h3 {
    margin: 0;
    font: 700 28px/1.2 var(--display);
  }
  h3 {
    font-size: 17px;
  }
  p {
    margin: 0;
  }
  .record {
    color: var(--muted);
  }
  .daily small {
    display: block;
    font-size: 14px;
    color: var(--gold);
  }
  .row.three {
    width: min(100%, 340px);
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }
  .three button {
    padding: 6px 2px;
    font-size: 15px;
  }
  .opened {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 4px 8px;
    font-weight: 700;
    color: var(--ink);
    background: var(--gold);
  }
  .opened span {
    width: 48px;
    height: 48px;
  }
  .seed {
    user-select: text;
    -webkit-user-select: text;
  }
  .row {
    width: min(100%, 360px);
    min-height: 48px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    text-align: left;
  }
  select {
    min-height: 44px;
    padding: 0 12px;
    font: inherit;
    color: var(--paper);
    background: #5d3a22;
    border: 1px solid #ffffff38;
  }
  input[type='checkbox'] {
    width: 28px;
    height: 28px;
    accent-color: var(--gold);
  }
  .notice {
    max-width: 360px;
    padding: 10px 14px;
    background: var(--danger);
    color: #fff;
  }
  .floating {
    position: fixed;
    top: 60px;
    left: 50%;
    transform: translateX(-50%);
    width: 90%;
    z-index: 5;
  }
  .shade {
    position: fixed;
    inset: 0;
    z-index: 4;
    display: grid;
    align-items: end;
    justify-items: center;
    background: #0008;
  }
  .sheet {
    width: min(100%, 560px);
    max-height: 100%;
    overflow-y: auto;
    display: grid;
    gap: 10px;
    padding: 24px 24px max(24px, env(safe-area-inset-bottom));
    background: var(--paper);
    color: var(--ink);
    text-align: center;
  }
  .sheet .record {
    color: #6b4a2f;
    font-weight: 600;
  }
  .sheet button:not(.primary) {
    background: none;
    border-color: #2a1a1066;
    color: var(--ink);
  }
  .total {
    font: 700 22px/1.3 var(--display);
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    justify-content: space-between;
    padding: 4px 0;
    border-bottom: 1px solid #2a1a1022;
  }

  @media (orientation: landscape) {
    .split {
      flex-direction: row;
      justify-content: center;
      gap: clamp(24px, 6vw, 96px);
      padding-block: 12px;
    }
    .split > div {
      flex: 0 1 360px;
      min-width: 0;
      max-height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }
    .sheet > .primary {
      position: sticky;
      bottom: 0;
      z-index: 1;
    }
  }
  @media (orientation: landscape) and (max-height: 480px) {
    .page {
      --big: 174px;
    }
    .split > div {
      gap: 8px;
    }
    .sheet {
      gap: 6px;
      padding-block: 12px 0;
    }
    .sheet > button:last-child {
      margin-bottom: max(12px, env(safe-area-inset-bottom));
    }
  }
  @media (orientation: landscape) and (min-height: 600px) {
    .shade {
      align-items: center;
    }
    .sheet {
      max-height: calc(100% - 48px);
      padding-bottom: 24px;
      border: 4px solid var(--edge);
    }
  }
</style>
