// The mockup player every screen shares: one clock over the one scripted day,
// the control bar and the event log. None of this is part of the product.
window.ACC = window.ACC || {}

// A mockup control inside a screen: moves the clock to when a step is ready.
// Dark like the mockup bar, so it never reads as part of the app. In the app,
// time just passes.
ACC.skipCls = 'inline-flex shrink-0 items-center gap-2 rounded-full bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-slate-100 hover:bg-slate-700'
ACC.skipLabel = (time) => `<span class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Mockup</span>Skip to ${time} ▸`

ACC.hhmmss = (sec) => `${ACC.hhmm(sec)}:${String(sec % 60).padStart(2, '0')}`

// Alpine component for a screen. `screen` supplies `view(s)` and any extra
// state; keys listed in `hashKeys` are kept in the URL beside the time.
ACC.player = (screen) => ({
  t: ACC.sec(ACC.cast.day.start),
  start: ACC.sec(ACC.cast.day.start),
  end: ACC.sec(ACC.cast.day.end),
  playing: false,
  speed: 1,   // Play at 1×, 2× or 4×
  timer: null,
  showLog: false,
  showScenario: false,
  notesOn: ACC.notes ? ACC.notes.on() : true,
  s: null,
  v: null,
  hashKeys: [],
  ...screen,

  init() {
    // Deep link to a moment, e.g. index.html#t=09:30:00
    const q = new URLSearchParams(location.hash.slice(1))
    if (q.get('t')) this.t = ACC.sec(q.get('t'))
    for (const k of this.hashKeys) if (q.get(k)) this[k] = q.get(k)
    this.refresh()
    for (const k of ['t', ...this.hashKeys]) this.$watch(k, () => this.refresh())
  },
  refresh() {
    this.s = ACC.fold(ACC.scenario, +this.t)
    this.v = this.view(this.s)
    window.history.replaceState(null, '', `#${this.hash()}`)
  },
  hash() {
    const q = new URLSearchParams({ t: ACC.hhmmss(this.t) })
    for (const k of this.hashKeys) if (this[k]) q.set(k, this[k])
    return q.toString().replace(/%3A/g, ':').replace(/%2C/g, ',')
  },
  // Buttons move the scripted day forward; they never invent events.
  jumpTo(e) { if (e) this.t = ACC.sec(e.at) },
  // Next and Prev step between beats: the moments something changes on a screen.
  nextEvent() {
    const at = ACC.beats.find((x) => x > this.t)
    if (at) this.t = at
  },
  prevEvent() {
    const at = [...ACC.beats].reverse().find((x) => x < this.t)
    this.t = at || this.start
  },
  // Play runs the clock at one steady rate: at 1×, a scripted minute every
  // second and a half. The day's events are spaced a few minutes apart, so each
  // one can be seen before the next. 2× and 4× run the same clock faster.
  nextSpeed() { this.speed = { 1: 2, 2: 4, 4: 1 }[this.speed] },
  togglePlay() {
    this.playing = !this.playing
    clearInterval(this.timer)
    if (!this.playing) return
    if (this.t >= this.end) this.t = this.start
    this.timer = setInterval(() => {
      this.t = Math.min(this.end, this.t + 4 * this.speed)
      if (this.t >= this.end) this.togglePlay()
    }, 100)
  },
})

// Writes the control bar and event log into the page. Call it from an inline
// script right after <body x-data>, before Alpine starts. `extra` is markup
// for screen-specific controls, such as the browser switch. `scenario` is the
// markup for a panel that explains the scripted day; it adds a Scenario button.
ACC.mountControls = function (extra = '', { scenario = '' } = {}) {
  const pillBtn = 'rounded-full bg-slate-800 px-3 py-1 hover:bg-slate-700'
  document.currentScript.insertAdjacentHTML('afterend', `
<div class="sticky top-0 z-30 bg-slate-900 text-slate-100">
  <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2 text-sm">
    <span class="mr-1 text-xs font-medium uppercase tracking-wide text-slate-400" data-hint="This dark bar is the mockup's own controls. It is not part of the product.">Mockup</span>
    ${extra}
    <button class="${pillBtn}" @click="prevEvent()" data-hint="Step back to the previous moment where something changed.">◀ Prev</button>
    <button class="w-16 ${pillBtn}" @click="togglePlay()" x-text="playing ? 'Pause' : 'Play'" data-hint="Run the clock through the hour at a steady pace. Phones open by themselves when a notification arrives. Press again to pause."></button>
    <button class="w-12 ${pillBtn} font-mono" @click="nextSpeed()" x-text="speed + '×'" data-hint="Play speed. Click to switch between 1×, 2× and 4×."></button>
    <button class="${pillBtn}" @click="nextEvent()" data-hint="Step forward to the next moment where something changes.">Next ▶</button>
    <input type="range" class="min-w-[120px] flex-1 accent-white" :min="start" :max="end" step="1" x-model.number="t" aria-label="Scenario clock" data-hint="The hour, 09:00 to 10:00. Drag to any moment; everything on the page follows.">
    <span class="w-12 font-mono" x-text="ACC.hhmm(t)" data-hint="The time in the scenario right now."></span>
    <button class="rounded-full px-3 py-1" :class="notesOn ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-800 text-slate-500 hover:bg-slate-700'" @click="notesOn = ACC.notes.toggle()" x-text="notesOn ? '◇ Design notes: on' : '◇ Design notes: off'" data-hint="Design notes are the small violet ◇ marks and dashed notes that say what is invented or made up. Turn them off to see the product as a user would."></button>
    ${scenario ? `<button class="rounded-full px-3 py-1" :class="showScenario ? 'bg-white text-slate-900' : 'bg-slate-800 hover:bg-slate-700'" @click="showScenario = !showScenario; showLog = false" data-hint="What this scenario is: who's who, the four clients, and the hour moment by moment.">Scenario</button>` : ''}
    <button class="rounded-full px-3 py-1" :class="showLog ? 'bg-white text-slate-900' : 'bg-slate-800 hover:bg-slate-700'" @click="showLog = !showLog; showScenario = false" data-hint="Every event up to now, newest first: the raw record every screen is built from.">Event log</button>
  </div>
</div>

${scenario ? `
<div class="fixed bottom-4 right-4 top-[60px] z-40 w-full max-w-xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 text-slate-900 shadow-xl" :class="showScenario ? '' : 'hidden'">
  <div class="mb-3 flex items-center justify-between">
    <div class="${ACC.cls.label}">The scenario</div>
    <button class="text-sm text-slate-500 hover:text-slate-800" @click="showScenario = false">Close</button>
  </div>
  ${scenario}
</div>` : ''}

<template x-if="showLog && s">
  <div class="fixed bottom-4 right-4 top-[60px] z-40 w-full max-w-md overflow-y-auto rounded-lg border border-slate-200 bg-white p-5 shadow-xl">
    <div class="mb-4 flex items-center justify-between">
      <div class="${ACC.cls.label}" x-text="\`Event log · \${s.log.length} events to \${ACC.hhmm(t)}\`"></div>
      <button class="text-sm text-slate-500 hover:text-slate-800" @click="showLog = false">Close</button>
    </div>
    <ol class="space-y-2.5 text-sm">
      <template x-for="(e, i) in [...s.log].reverse()" :key="i">
        <li class="flex gap-3">
          <span class="w-11 shrink-0 font-mono text-slate-400" x-text="e.at.slice(0, 5)"></span>
          <span class="w-24 shrink-0"><span :class="ACC.pill(ACC.status.source[e.source].tone)" x-text="ACC.status.source[e.source].label"></span></span>
          <span class="text-slate-700" x-text="ACC.describe(e)"></span>
        </li>
      </template>
    </ol>
  </div>
</template>`)
}
