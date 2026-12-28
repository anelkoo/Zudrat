<script lang="ts">
  import { onMount } from 'svelte'
  import { rewardFor } from './lib/engine/config.ts'
  import { type FoeId } from './lib/engine/foes.ts'
  import { cycleAfter, matchWinner, startRun } from './lib/engine/run.ts'
  import { pocketOf } from './lib/engine/stoss.ts'
  import { type Run } from './lib/engine/run.ts'
  import { euro, languageOf, textsFor } from './lib/i18n/index.ts'
  import { claimWindow } from './lib/storage/lock.ts'
  import { DEFAULTS, type GameRecord, type Settings, isBetter, loadCycle, loadRecord, loadSettings } from './lib/storage/profile.ts'
  import { Saver } from './lib/storage/save.ts'
  import { type Slots, openSlots } from './lib/storage/slots.ts'
  import { Game, type GameEvent } from './lib/ui/game.svelte.ts'
  import { playSound } from './lib/ui/sound.ts'
  import Kiebitz from './lib/ui/Kiebitz.svelte'
  import Shop from './lib/ui/Shop.svelte'
  import Table from './lib/ui/Table.svelte'
  import Tutorial from './lib/tutorial/Tutorial.svelte'

  let screen: 'loading' | 'blocked' | 'start' | 'game' | 'options' | 'tutorial' = $state('loading')
  let settings: Settings = $state({ ...DEFAULTS })
  let record = $state<GameRecord | null>(null)
  let newRecord = $state(false)
  let game = $state.raw<Game | null>(null)
  let notice = $state<'saveBroken' | 'loadFailed' | null>(null)
  let saveFailed = $state(false)
  let askNew = $state(false)
  let slots: Slots | null = null
  /** Who has not played yet, for the next run. */
  let cycle: FoeId[] | undefined
  let saver: Saver | null = null

  let t = $derived(textsFor(settings))
  let result = $derived(game && !game.shown && !game.run.over && !game.run.shop ? game.run.round.result : null)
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

  function start() {
    // giving up a run counts too
    if (game && !game.run.over) keepRecord(game.run)
    const run = startRun(crypto.getRandomValues(new Int32Array(1))[0], cycle)
    newRecord = askNew = false
    notice = null
    onChange(run)
    open(run)
  }

  function onChange(run: Run) {
    saver?.save(run)
    const rest = cycleAfter(run)
    if (rest.length !== cycle?.length) slots?.put('cycle', rest).catch(() => (saveFailed = true))
    cycle = rest
    if (run.over) keepRecord(run)
  }

  function keepRecord(run: Run) {
    if (!isBetter(run, record)) return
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

  const oneOf = (lines: string[], n: number) => lines[Math.abs(n) % lines.length]
  const visit = Math.floor(Math.random() * 100)

  const running = $derived(game !== null && !game.run.over)
</script>

{#if screen === 'blocked'}
  <main class="page">
    <h1>Zudrat</h1>
    <p>{t.otherWindow}</p>
    <button class="primary" onclick={() => location.reload()}>{t.reload}</button>
  </main>
{:else if screen === 'start'}
  <main class="page">
    <h1>Zudrat</h1>
    <p>{t.tagline}</p>
    <Kiebitz big mood="happy">{oneOf(t.quotes.hello, visit)}</Kiebitz>
    {#if notice}<p class="notice" role="alert">{t[notice]}</p>{/if}
    {#if running}
      <button class="primary" onclick={() => (screen = 'game')}>{t.resume}</button>
      <button onclick={() => (askNew ? start() : (askNew = true))}>{askNew ? t.newRunAsk : t.play}</button>
    {:else}
      <button class="primary" onclick={start}>{t.play}</button>
    {/if}
    <button onclick={() => (screen = 'options')}>{t.options}</button>
    <p class="record">{record ? `${t.record}: ${t.recordLine(record.stage, euro(record.money))}` : t.noRecord}</p>
  </main>
{:else if screen === 'options'}
  <main class="page">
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
    <button onclick={() => (screen = 'tutorial')}>{t.tutorial.open}</button>
    <button class="primary" onclick={() => (screen = 'start')}>{t.back}</button>
  </main>
{:else if screen === 'tutorial'}
  <Tutorial {t} {onEvent} onEnd={endTutorial} />
{:else if screen === 'game' && game}
  {#if game.run.shop}
    <Shop {game} {t} onMenu={() => (screen = 'start')} />
  {:else}
    <Table {game} {t} onMenu={() => (screen = 'start')} />
  {/if}
  {#if saveFailed}<p class="notice floating" role="alert">{t.saveFailed}</p>{/if}
  {#if over}
    <div class="shade">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="over-title">
        <h2 id="over-title">{over.reason === 'caught' ? t.overCaught : t.overLost}</h2>
        <p>{over.reason === 'caught' ? t.overBy[over.by] : t.overLostText(t.foes[game.run.foe].name)}</p>
        <Kiebitz mood={newRecord ? 'happy' : over.reason === 'caught' ? 'shocked' : 'sly'}>
          {oneOf(t.quotes[newRecord ? 'tipRecord' : over.reason === 'caught' ? 'tipCaught' : 'tipLost'], game.run.rng.s)}
        </Kiebitz>
        <p class="total">{t.recordLine(game.run.stage, euro(game.run.money))}</p>
        <p class="record">
          {newRecord ? t.newRecord : record ? `${t.record}: ${t.recordLine(record.stage, euro(record.money))}` : ''}
        </p>
        <h3>{t.tricksUsed}</h3>
        <ul>
          {#each ['peek', 'swap', 'ace'] as const as kind (kind)}<li>{t.tricks[kind]}<strong>{game.run.used[kind]}</strong></li>{/each}
        </ul>
        <!-- svelte-ignore a11y_autofocus -->
        <button class="primary" autofocus onclick={start}>{t.again}</button>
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
          {#if (rewardFor(game.run.stage) || !game.run.match[1]) && game.run.stoss.length < pocketOf(game.run)}<p>{t.stossWon}</p>{/if}
          <p>{t.matchWon(game.run.stage + 1)}</p>
        {/if}
        <!-- svelte-ignore a11y_autofocus -->
        <button class="primary" autofocus onclick={() => game!.act({ type: 'next' })}>{t.next}</button>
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
  .page > button {
    width: min(100%, 300px);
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
</style>
