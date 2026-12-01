// What there is to look at beyond the chat: the audit, a client, a note.
// One model feeds both the auditor's in-app screens (shared/views/phones.js)
// and the browser, which is the same account on a bigger screen: the same
// conversation on the left, and what Tend is working on beside it. The provider
// and the client can sign in too; each sees only their own side.
window.ACC = window.ACC || {}

const hhmm = (at) => ACC.short(at)

// One client's part of the audit: their plan, each note with its evidence and
// checks, and anything found about them.
function clientModel(s, id, rows) {
  const c = ACC.cast.clients[id]
  const version = s.planVersion[id] || 'old'
  const row = rows.find((r) => r.id === id) || null
  const change = s.planChange[id] || null
  const notes = ACC.notesOf(id).map((n) => {
    const st = s.notes[n.id] || null
    return {
      ...n,
      st,
      badge: st ? ACC.status.result[st.result] : null,
      was: st && st.was ? ACC.status.result[st.was] : null,
      checks: st ? st.checks.map((ch) => ({ ...ch, label: ACC.rules.find(([r]) => r === ch.rule)[1], out: ACC.status.outcome[ch.outcome] })) : [],
      question: s.questions.find((q) => q.note === n.id) || null,
      // The agent stopped: it may have misread this note and won't guess.
      stopped: !!(n.needsPerson && st && st.result === 'needs_review'),
      correction: s.corrections[n.id] || null,
    }
  })
  return {
    id,
    name: ACC.nameOf(id),
    row,
    step: row ? ACC.status.step[row.step] : ACC.status.step.queued,
    plan: c.plans[version],
    planIsNew: version === 'new',
    change: change && { ...change, time: hhmm(change.at), from: c.plans.old.generated, flipped: change.flipped && change.flipped.map((nid) => ({ id: nid, file: ACC.noteDef(nid).file })) },
    notes,
    // Read but not shown one by one: the rest of the month, all approved.
    others: row ? row.counts.approved - notes.filter((n) => n.st && n.st.result === 'approved').length : 0,
    othersTotal: c.others,
    requests: Object.values(s.approvals).filter((a) => a.client === id).map((a) => ({ ...a, time: hhmm(a.sentAt) })),
    gaps: s.gaps.filter((g) => g.client === id),
  }
}

// The whole audit, as the auditor sees it.
ACC.auditModel = function (s) {
  const rows = ACC.rows(s)
  const totals = ACC.totals(rows)
  const state = ACC.runState(s)
  const steps = ACC.planSteps(s)
  // Reading is done the moment the last note is read, whatever the clock says.
  if (rows.length && totals.read === totals.total) steps[0].state = 'done'
  const clients = {}
  for (const id of Object.keys(ACC.cast.clients)) clients[id] = clientModel(s, id, rows)

  // Every point where the agent needed a person: who it asked, what they said.
  const moments = s.questions.map((q) => ({
    key: q.id, client: q.client, name: ACC.nameOf(q.client), note: q.note || null,
    who: q.to === 'provider' ? 'Service provider' : 'Client',
    asked: q.text, answer: q.answerText || null, at: hhmm(q.at), sort: q.at, answeredAt: q.answer ? hhmm(q.answer.at) : null,
  }))
  for (const n of ACC.noteDefs) {
    if (!n.needsPerson || !s.notes[n.id]) continue
    const fix = s.corrections[n.id]
    moments.push({
      key: n.id, client: n.client, name: ACC.nameOf(n.client), note: n.id, who: 'Compliance auditor',
      asked: `I read the service date on a handwritten note as ${n.dateWritten}, which can't be right for this plan, and I won't guess. What does it say?`,
      answer: fix ? `It says ${fix.to}` : null, at: hhmm(n.audits[0].at), sort: n.audits[0].at, answeredAt: fix ? hhmm(fix.at) : null,
    })
  }
  moments.sort((a, b) => ACC.sec(a.sort) - ACC.sec(b.sort))

  // Exceptions first: the clients with something to look at, and why. The
  // rest are folded away behind one line.
  const why = (r) => {
    if (r.pause) return `Waiting on the ${r.pause.who.toLowerCase()}`
    const gap = s.gaps.find((g) => g.client === r.id)
    if (gap) return 'Planned care not delivered'
    if (r.counts.needs_review) return `${r.counts.needs_review} ${r.counts.needs_review === 1 ? 'note needs' : 'notes need'} review`
    if (r.counts.not_approved) return `${r.counts.not_approved} ${r.counts.not_approved === 1 ? 'note' : 'notes'} not approved`
    return null
  }
  // One line saying what a client's notes came to.
  const line = (r) => {
    if (!r.checked) return r.read ? `${r.read} of ${r.total} notes read` : `${r.total} notes, not started`
    return ACC.results.filter((k) => r.counts[k]).map((k) => `${r.counts[k]} ${ACC.status.result[k].label.toLowerCase()}`).reverse().join(' · ')
  }
  const attention = rows.filter((r) => r.pause || (r.scripted && why(r))).map((r) => ({ ...r, why: why(r), line: line(r) }))
  const rest = rows.filter((r) => !attention.some((a) => a.id === r.id)).map((r) => ({ ...r, why: null, line: line(r) }))
  const restDone = rest.filter((r) => r.step === 'done').length
  const restLine = `Show the other ${rest.length}: ${restDone} done${rest.length - restDone ? `, ${rest.length - restDone} still being checked` : ''}`

  // Everything that happened, in plain words, newest first.
  const WHO = { agent: [ACC.app, 'info'], rules: ['Rules', 'neutral'], auditor: ['You', 'go'], provider: ['Provider', 'go'], client: ['Client', 'go'] }
  const last = {}
  const activity = []
  for (const e of s.log) {
    const name = e.client ? `${ACC.nameOf(e.client)}: ` : ''
    const q = e.id && s.questions.find((x) => x.id === e.id)
    let text = null
    switch (e.kind) {
      case 'suggested': text = `Offered ${e.options.length} things it could do for October`; break
      case 'delegated': text = `Chose “${s.suggestion.options[e.step.pick].label}”`; break
      case 'planned': text = `Made a plan with ${ACC.cast.plan.length} steps`; break
      case 'started': text = 'Started on 40 clients, several at a time'; break
      case 'audited': {
        const result = ACC.decide(e.checks)
        // A note is worth a line when it isn't approved, or when its result changes.
        if (result !== 'approved' || (last[e.note] && last[e.note] !== result)) text = `${name}${ACC.noteDef(e.note).file} checked: ${ACC.status.result[result].label}${last[e.note] && last[e.note] !== result ? ` (was ${ACC.status.result[last[e.note]].label})` : ''}`
        last[e.note] = result
        break
      }
      case 'held': text = `${name}held a question for the provider, to send with the rest once every note is read`; break
      case 'batched': text = `Sent the ${e.to} ${e.questions} questions and ${e.notices} notice in one message`; break
      case 'told': text = `${name}told the ${e.to} two visits can't be approved yet`; break
      case 'asked': text = `${name}${e.waiting.replace('Asked', `asked the ${e.to}`)}`; break
      case 'answered': text = `${ACC.nameOf(q.client)}: answered “${q.options[e.pick].label}”`; break
      case 'sent': text = `${name}${e.type.toLowerCase()} sent to ${e.to}, approved by ${e.by}`; break
      case 'gap_recorded': text = `${name}recorded planned care not delivered`; break
      case 'plan_uploaded': text = `${name}sent a new support plan`; break
      case 'plan_read': text = `${name}read the new plan (${e.added.join(', ')} added); checking this client again`; break
      case 'rechecked': text = `${name}re-check done, ${e.flipped.length} notes changed result`; break
      case 'corrected': text = `${name}corrected the ${e.field.toLowerCase()} from ${e.from} to ${e.to}`; break
      case 'finished': text = 'Finished. Evidence pack ready to sign'; break
      case 'signed': text = 'Signed the evidence pack'; break
    }
    if (text) activity.unshift({ at: hhmm(e.at), who: WHO[e.source][0], tone: WHO[e.source][1], text })
  }

  const headline = state === 'none' ? 'Not started' : state === 'running' ? `${totals.done} of ${totals.clients || 40} clients done` : `${totals.checked.toLocaleString('en-AU')} notes across ${totals.clients} clients`
  const sentence = state === 'none' ? `${ACC.app} hasn't been asked to audit October yet.`
    : state === 'running' ? `${ACC.app} is working through clients. ${totals.checked.toLocaleString('en-AU')} of ${totals.total.toLocaleString('en-AU')} notes checked so far.`
    : state === 'finished' ? `Evidence pack built at ${hhmm(s.run.finishedAt)}. Waiting for you to sign it.`
    : `Evidence pack built at ${hhmm(s.run.finishedAt)} and signed at ${hhmm(s.run.signedAt)}.`

  return {
    state,
    status: ACC.status.run[state],
    run: s.run,
    ready: state === 'finished' || state === 'signed',
    headline,
    sentence,
    pct: totals.total ? Math.round((100 * totals.checked) / totals.total) : 0,
    activity,
    attention,
    rest,
    restLine,
    rows,
    totals,
    steps,
    tiles: ACC.results.map((k) => ({ key: k, ...ACC.status.result[k], n: totals.counts[k] })),
    pauses: ACC.pauses(s).map((p) => ({ ...p, name: ACC.nameOf(p.client) })),
    gaps: s.gaps.map((g) => ({ ...g, name: ACC.nameOf(g.client) })),
    requests: Object.values(s.approvals).map((a) => ({ ...a, name: ACC.nameOf(a.client), time: hhmm(a.sentAt) })),
    moments,
    clients,
  }
}

// The provider's side: only what the agent asked or told them, and what they sent.
ACC.providerWeb = function (s) {
  return {
    questions: s.questions.filter((q) => q.to === 'provider').map((q) => ({
      key: q.id, name: ACC.nameOf(q.client), text: q.text, answer: q.answerText || null, at: hhmm(q.at), answeredAt: q.answer ? hhmm(q.answer.at) : null,
    })),
    notices: s.log.filter((e) => e.kind === 'told' && e.to === 'provider').map((e) => ({ at: hhmm(e.at), text: e.text })),
    plans: s.log.filter((e) => e.kind === 'plan_uploaded').map((e) => ({
      at: hhmm(e.at), name: ACC.nameOf(e.client), file: e.step.attach, added: s.planChange[e.client] ? s.planChange[e.client].added : [],
    })),
  }
}

// The client's side, in plain words: their plan, their care, what they agreed to.
// Nothing about other clients, and no audit results.
ACC.clientWeb = function (s) {
  const id = ACC.cast.clientPhone
  const c = ACC.cast.clients[id]
  const row = ACC.rows(s).find((r) => r.id === id) || null
  const visits = ACC.notesOf(id).filter((n) => s.notes[n.id]).map((n) => ({
    key: n.id, date: n.date, what: n.description, inPlan: s.notes[n.id].result === 'approved',
  })).sort((a, b) => parseInt(a.date) - parseInt(b.date))
  return {
    name: ACC.nameOf(id),
    first: ACC.nameOf(id).split(' ')[0],
    plan: c.plans[s.planVersion[id] || 'old'],
    visits,
    others: row ? row.counts.approved - visits.filter((v) => v.inPlan).length : 0,
    questions: s.questions.filter((q) => q.to === 'client').map((q) => ({ key: q.id, text: q.text, answer: q.answerText || null, at: hhmm(q.at) })),
    // Only what was sent in their name: none of what the agent told anyone else.
    requests: Object.values(s.approvals).filter((a) => a.client === id).map((a) => ({ id: a.id, type: a.type, to: a.to, lines: a.lines, time: hhmm(a.sentAt) })),
  }
}

// ---------- Markup ----------

// One note, in full: result, facts, quoted words, anything asked about it, and
// the six checks. Reads `n` (the note) and `c` (its client) from the scope.
ACC.noteCardHtml = () => `
<article class="space-y-3 rounded-3xl bg-white p-5" :class="n.stopped ? 'ring-1 ring-amber-400/70' : ''" :data-web="n.id">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h4 class="font-medium text-slate-900"><span x-text="n.file"></span> <span class="text-xs font-normal text-slate-400" x-text="n.id"></span></h4>
    <span class="flex items-center gap-2">
      <template x-if="n.was"><span class="flex items-center gap-2"><span :class="ACC.pill(n.was?.tone)" class="line-through" x-text="n.was?.label"></span><span class="text-slate-400">→</span></span></template>
      <span :class="ACC.pill(n.badge?.tone)" x-text="n.badge?.label"></span>
    </span>
  </div>
  <p class="text-sm text-slate-600" x-text="\`Client named: \${c.name} · Service date as written: \${n.st?.facts?.date} · Provider named: \${n.st?.facts?.provider || 'not stated'}\`"></p>
  <div class="text-sm text-slate-700">
    <span class="font-medium" x-text="n.service"></span> — <span x-text="n.description"></span>
    <blockquote class="mt-1 border-l-2 border-slate-300 pl-3 italic text-slate-600" x-text="\`“\${n.quote}”\`"></blockquote>
  </div>

  <template x-if="n.stopped">
    <div class="space-y-3 rounded-2xl bg-amber-50 p-4 text-sm">
      <div class="text-amber-800">Tend stopped here. The date it read can't be right for this plan, and it will not guess. It has asked you in the conversation.</div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <div class="mb-1 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">The scanned note <span class="acc-note-chip" data-note="A stand-in for the scanned page. The real screen would show the image with the date region highlighted.">◇ stand-in</span></div>
          <div class="rounded-xl bg-white px-4 py-3 font-serif text-2xl italic text-slate-700">Date: <span x-text="n.scan"></span></div>
        </div>
        <div>
          <div class="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">What the model read</div>
          <div class="rounded-xl bg-white px-3 py-2 font-mono text-base text-slate-900" x-text="n.dateWritten"></div>
        </div>
      </div>
    </div>
  </template>

  <template x-if="n.correction">
    <div class="text-sm text-slate-600" x-text="\`\${n.correction?.field} corrected from \${n.correction?.from} to \${n.correction?.to} by the compliance auditor at \${ACC.short(n.correction?.at || '')}. The rules then ran again.\`"></div>
  </template>

  <template x-if="n.question">
    <div class="space-y-1 rounded-2xl bg-slate-100 p-3.5 text-sm">
      <div><span class="font-medium text-slate-900" x-text="\`Tend to service provider, \${ACC.short(n.question?.at || '')}:\`"></span> <span class="text-slate-700" x-text="n.question?.text"></span></div>
      <div :class="n.question?.answer ? 'text-slate-700' : 'text-amber-700'" x-text="n.question?.answer ? \`Service provider, \${ACC.short(n.question.answer.at)}: \${n.question.answerText}\` : 'No answer yet.'"></div>
    </div>
  </template>

  <table class="w-full table-fixed text-left text-sm">
    <thead class="text-xs uppercase text-slate-500">
      <tr><th class="w-1/4 py-1 font-medium">Check</th><th class="w-1/6 py-1 font-medium">Result</th><th class="py-1 font-medium">Why</th></tr>
    </thead>
    <tbody>
      <template x-for="ch in n.checks" :key="ch.rule">
        <tr class="border-t border-slate-100 align-top" :class="ch.out.row">
          <td class="py-1.5 pr-2 text-slate-700" x-text="ch.label"></td>
          <td class="py-1.5 pr-2 font-medium" :class="ch.out.ink" x-text="ch.out.label"></td>
          <td class="py-1.5 text-slate-600" x-text="ch.why"></td>
        </tr>
      </template>
    </tbody>
  </table>
</article>`

// One client opened in place in the browser's client list. Reads `c`.
const clientDetailHtml = () => `
<div class="space-y-4 px-1 pb-5 pt-2">
  <div class="text-sm">
    <div class="mb-1 flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
      <span data-term="plan">Support plan</span>
      <span class="normal-case tracking-normal text-slate-400" x-text="\`generated \${c.plan.generated}\`"></span>
      <template x-if="c.planIsNew"><span :class="ACC.pill('info')">New today</span></template>
    </div>
    <ul class="text-slate-700">
      <template x-for="svc in c.plan.services" :key="svc.name">
        <li class="flex flex-wrap items-center gap-x-2 py-0.5">
          <span class="font-medium" x-text="svc.name"></span>
          <span class="text-slate-500" x-text="[svc.sub, svc.every, svc.provider].filter(Boolean).join(' · ')"></span>
          <template x-if="svc.added"><span :class="ACC.pill('go')">Added</span></template>
        </li>
      </template>
    </ul>
  </div>

  <template x-if="c.change">
    <div class="rounded-2xl bg-white p-4 text-sm text-slate-600">
      <span class="font-medium text-slate-900" x-text="\`New support plan, read at \${c.change?.time}.\`"></span>
      <span x-text="\`The plan generated \${c.change?.from} was replaced by one generated \${c.plan.generated}: \${c.change?.added?.join(', ')} added. Only this client was checked again.\`"></span>
      <span class="font-medium text-slate-900" x-text="c.change?.flipped ? \`\${c.change.flipped.length} notes changed from Not approved to Approved.\` : 'Checking again now.'"></span>
    </div>
  </template>

  <template x-for="g in c.gaps" :key="g.service">
    <div class="rounded-2xl bg-white p-4 text-sm ring-1 ring-amber-400/70">
      <div class="font-medium text-slate-900">Planned care not delivered</div>
      <div class="text-slate-700" x-text="g.service"></div>
      <div class="text-slate-600" x-text="g.text"></div>
    </div>
  </template>

  <template x-for="a in c.requests" :key="a.id">
    <div class="rounded-2xl bg-white p-4 text-sm">
      <div class="font-medium text-slate-900" x-text="a.type"></div>
      <div class="text-slate-600" x-text="\`\${a.why} Sent to \${a.to} at \${a.time}, approved by \${a.by}.\`"></div>
    </div>
  </template>

  <template x-for="n in c.notes" :key="n.id">
    <div>
      <template x-if="!n.st"><div class="flex items-center justify-between rounded-2xl border border-dashed border-slate-400 px-4 py-3 text-sm text-slate-500"><span x-text="n.file"></span><span>Not checked yet</span></div></template>
      <template x-if="n.st">${ACC.noteCardHtml()}</template>
    </div>
  </template>
  <p class="text-sm text-slate-600" x-text="\`\${c.others} of \${c.othersTotal} other October notes checked so far: all approved.\`"></p>
</div>`

const ACCOUNTS = [
  ['auditor', 'Compliance auditor', 'Primary aged care auditor'],
  ['provider', 'Service provider', () => ACC.cast.provider],
  ['client', 'Client', () => ACC.nameOf(ACC.cast.clientPhone)],
]
const sub = (x) => (typeof x === 'function' ? x() : x)

// The browser's look follows the phone's: white, large type, soft grey cards
// with no borders, an amber outline where a person is needed.
const CARD = 'rounded-3xl bg-slate-100 p-5'
const NEEDS = `${CARD} ring-1 ring-amber-400/70`
const EYEBROW = 'text-[11px] font-semibold uppercase tracking-wide text-slate-500'
const H2 = 'text-lg font-semibold text-slate-900'
const LINK = 'font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-slate-900'
const TRUST = `<p class="pt-2 text-center text-xs text-slate-400">The model reads. The rules decide. A person approves anything sent outside.</p>`

// The left of the browser: the same conversation as on the phone.
function conversation(key) {
  const { thread, composer } = ACC.chatParts(key, 'webLook(m.closer)')
  return `
  <div data-chat class="flex min-h-0 flex-col border-r border-slate-200">
    <div class="shrink-0 px-5 pb-1 pt-4">
      <div class="${EYEBROW}">Your conversation with ${ACC.app}</div>
      <div class="text-sm text-slate-500">${ACC.people[key].chat()}</div>
    </div>
    <div class="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-3" x-effect="stick($el, v.phones.${key}.size + '|' + web + '|' + account + '|' + (draft.${key} != null))">
${thread}
    </div>
    <div class="shrink-0 px-4 pb-4 pt-2">
${composer}
    </div>
  </div>`
}

// One client's row in the workspace, opening in place to its notes.
const clientRow = (list) => `
<template x-for="r in ${list}" :key="r.id">
  <div :data-web="r.id">
    <button class="flex w-full items-center justify-between gap-3 py-3 text-left" :class="r.scripted ? '' : 'cursor-default'" :disabled="!r.scripted" @click="toggleClient(r.id)">
      <span class="min-w-0">
        <span class="block truncate" :class="r.scripted ? 'font-medium text-slate-900' : 'text-slate-600'"><span x-text="r.name"></span> <span class="text-xs font-normal text-slate-400" x-text="r.id"></span></span>
        <span class="block truncate text-sm" :class="r.why ? 'text-amber-700' : 'text-slate-500'" x-text="r.why || r.line"></span>
      </span>
      <span class="flex shrink-0 items-center gap-2">
        <span :class="ACC.pill(ACC.status.step[r.step].tone)" x-text="ACC.status.step[r.step].label"></span>
        <span class="w-4 text-center text-slate-400" :class="r.scripted ? '' : 'invisible'" x-text="expanded[r.id] ? '⌃' : '›'"></span>
      </span>
    </button>
    <template x-for="c in (r.scripted && expanded[r.id] ? [v.audit.clients[r.id]] : [])" :key="c.id">${clientDetailHtml()}</template>
  </div>
</template>`

// The auditor's workspace: what Tend is doing, beside the conversation about it.
function auditorWorkspace() {
  const tabBtn = (id, label) => `<button class="rounded-full px-3.5 py-1.5 text-sm font-medium" :class="tab === '${id}' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'" @click="tab = '${id}'">${label}</button>`
  return `
  <div class="mx-auto max-w-3xl space-y-5 px-6 py-5">
    <div>
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="${EYEBROW}">Audit · <span x-text="ACC.cast.period"></span></div>
          <h2 class="mt-0.5 text-2xl font-semibold text-slate-900" x-text="v.audit.headline"></h2>
          <p class="text-slate-500" x-text="v.audit.sentence"></p>
        </div>
        <span :class="ACC.pill(v.audit.status.tone)" x-text="v.audit.status.label"></span>
      </div>
      <div class="mt-3 h-1.5 rounded-full bg-slate-100"><div class="h-1.5 rounded-full bg-slate-800 transition-all" :style="\`width: \${v.audit.pct}%\`"></div></div>
    </div>

    <div class="flex w-fit gap-1 rounded-full bg-slate-100 p-1">
      ${tabBtn('overview', 'Overview')}
      <button class="rounded-full px-3.5 py-1.5 text-sm font-medium" :class="tab === 'clients' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'" @click="tab = 'clients'">Clients <span class="ml-0.5 rounded-full bg-amber-100 px-1.5 text-xs text-amber-800" :class="v.audit.attention.length ? '' : 'hidden'" x-text="v.audit.attention.length"></span></button>
      ${tabBtn('activity', 'Activity')}
    </div>

    <!-- Overview: where it stands, the plan, who it is waiting on, what it found -->
    <div :class="tab === 'overview' ? 'space-y-5' : 'hidden'">
      <div class="${NEEDS}" :class="v.audit.state === 'none' ? '' : 'hidden'">
        <div class="mb-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700">Needs you</div>
        <div class="font-medium text-slate-900">Nothing is running yet</div>
        <div class="text-slate-600">${ACC.app} will offer what it could do for October. Pick one in the conversation, here or on your phone.</div>
      </div>

      <div class="grid grid-cols-2 gap-x-8 gap-y-4 px-1 sm:grid-cols-4" :class="v.audit.rows.length ? '' : 'hidden'">
        <template x-for="tile in v.audit.tiles" :key="tile.key">
          <div :title="tile.meaning">
            <div class="text-3xl font-semibold leading-none" :class="tile.n ? tile.ink : 'text-slate-300'" x-text="num(tile.n)"></div>
            <div class="mt-1 text-sm text-slate-600" x-text="tile.label"></div>
          </div>
        </template>
      </div>

      <div class="${CARD}" :class="v.audit.run?.plannedAt ? '' : 'hidden'">
        <div class="${EYEBROW}">${ACC.app}'s plan</div>
        <ol class="mt-3 grid grid-cols-4 gap-3">
          <template x-for="p in v.audit.steps" :key="p.id">
            <li>
              <div class="h-1.5 rounded-full" :class="{ done: 'bg-emerald-500', active: 'bg-emerald-300 animate-pulse', waiting: 'bg-amber-400', pending: 'bg-slate-300' }[p.state]"></div>
              <div class="mt-2 text-sm leading-snug" :class="p.state === 'pending' ? 'text-slate-400' : 'text-slate-800'" x-text="p.label"></div>
              <div class="text-xs" :class="p.state === 'waiting' ? 'text-amber-700' : 'text-slate-500'" x-text="{ done: 'Done', active: 'In progress', waiting: 'Waiting on a person', pending: 'Not started' }[p.state]"></div>
            </li>
          </template>
        </ol>
      </div>

      <template x-for="p in v.audit.pauses" :key="p.client + p.who">
        <div class="${NEEDS}">
          <div class="mb-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700" x-text="p.who === 'Compliance auditor' ? 'Needs you' : 'Waiting on the ' + p.who.toLowerCase()"></div>
          <div class="font-medium text-slate-900" x-text="p.name"></div>
          <div class="text-slate-600" x-text="p.what + ', since ' + p.since + (p.who === 'Compliance auditor' ? '. Answer in the conversation.' : '.')"></div>
          <button class="mt-2 text-sm ${LINK}" @click="showClient(p.client)">See this client ›</button>
        </div>
      </template>

      <div class="${NEEDS}" :class="v.audit.state === 'finished' ? '' : 'hidden'">
        <div class="mb-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700">Needs you</div>
        <div class="font-medium text-slate-900">The evidence pack is ready</div>
        <div class="text-slate-600">Look through the clients and activity here, then sign it in the conversation.</div>
      </div>

      <div class="${CARD}" :class="v.audit.gaps.length || v.audit.requests.length ? '' : 'hidden'">
        <div class="${EYEBROW}">Findings beyond the notes</div>
        <ul class="mt-1 divide-y divide-slate-200">
          <template x-for="g in v.audit.gaps" :key="g.client + g.service">
            <li class="py-2.5"><div class="font-medium text-slate-900"><span x-text="g.name"></span>: planned care not delivered</div><div class="text-slate-600" x-text="g.service + '. ' + g.text"></div></li>
          </template>
          <template x-for="r in v.audit.requests" :key="r.id">
            <li class="py-2.5"><div class="font-medium text-slate-900"><span x-text="r.name"></span>: <span x-text="r.type.toLowerCase()"></span> sent</div><div class="text-slate-600" x-text="\`\${r.why} Sent to \${r.to} at \${r.time}, approved by \${r.by}.\`"></div></li>
          </template>
        </ul>
      </div>
    </div>

    <!-- Clients: exceptions first, each opening in place to its notes -->
    <div :class="tab === 'clients' ? 'space-y-4' : 'hidden'">
      <p class="text-slate-500" :class="v.audit.rows.length ? 'hidden' : ''">The audit has not started.</p>
      <div class="${CARD}" :class="v.audit.rows.length ? '' : 'hidden'">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="${EYEBROW}" x-text="v.audit.attention.length ? 'Worth a look · ' + v.audit.attention.length : 'Worth a look'"></div>
          <span class="acc-note-mark" data-note="Four clients carry the scripted story and can be opened. The other 36 are mock rows that move by the clock alone. Every count is made up.">◇</span>
        </div>
        <p class="mt-1 text-slate-500" :class="v.audit.attention.length ? 'hidden' : ''">Nothing needs a look right now.</p>
        <div class="divide-y divide-slate-200">${clientRow('v.audit.attention')}</div>
      </div>
      <button class="w-full rounded-2xl bg-slate-100 px-5 py-3 text-left text-sm font-medium text-slate-600 hover:bg-slate-200" :class="v.audit.rest.length ? '' : 'hidden'" @click="showAll = !showAll" x-text="showAll ? 'Hide the others' : v.audit.restLine"></button>
      <div class="${CARD}" :class="showAll && v.audit.rest.length ? '' : 'hidden'">
        <div class="${EYEBROW}">Everyone else</div>
        <div class="divide-y divide-slate-200">${clientRow('(showAll ? v.audit.rest : [])')}</div>
      </div>
    </div>

    <!-- Activity: what Tend asked, and everything it did -->
    <div :class="tab === 'activity' ? 'space-y-5' : 'hidden'">
      <div class="${CARD}">
        <div class="${EYEBROW}">Where ${ACC.app} stopped and asked a person</div>
        <p class="mt-1 text-slate-500" :class="v.audit.moments.length ? 'hidden' : ''">Nothing so far.</p>
        <ul class="divide-y divide-slate-200">
          <template x-for="m in v.audit.moments" :key="m.key">
            <li class="space-y-1 py-3">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-medium text-slate-900" x-text="m.name"></span>
                <span :class="ACC.pill(m.answer ? 'go' : 'caution')" x-text="m.answer ? 'Answered ' + m.answeredAt : 'Waiting since ' + m.at"></span>
                <span class="text-sm text-slate-500" x-text="'Asked the ' + m.who.toLowerCase() + ' at ' + m.at"></span>
              </div>
              <div class="text-slate-600" x-text="'“' + m.asked + '”'"></div>
              <div class="font-medium" :class="m.answer ? 'text-slate-900' : 'text-amber-700'" x-text="m.answer ? m.who + ': ' + m.answer : 'No answer yet.'"></div>
              <button class="text-sm ${LINK}" @click="showClient(m.client, m.note)" x-text="m.note ? 'See the note ›' : 'See this client ›'"></button>
            </li>
          </template>
        </ul>
      </div>
      <div class="${CARD}">
        <div class="${EYEBROW}">Everything that happened, newest first</div>
        <p class="mt-1 text-slate-500" :class="v.audit.activity.length ? 'hidden' : ''">Nothing so far.</p>
        <ol class="mt-1 space-y-2.5">
          <template x-for="(a, i) in v.audit.activity" :key="i">
            <li class="flex gap-3 text-sm">
              <span class="w-11 shrink-0 font-mono text-slate-400" x-text="a.at"></span>
              <span class="w-20 shrink-0"><span :class="ACC.pill(a.tone)" x-text="a.who"></span></span>
              <span class="text-slate-700" x-text="a.text"></span>
            </li>
          </template>
        </ol>
      </div>
    </div>
    ${TRUST}
  </div>`
}

// The provider's workspace: only their own notes and what was asked of them.
const providerWorkspace = () => `
  <div class="mx-auto max-w-3xl space-y-5 px-6 py-5">
    <div>
      <div class="flex items-center gap-2"><span class="${EYEBROW}">${ACC.cast.provider}</span><span class="acc-note-mark" data-note="Invented. The provider sees only what concerns their own notes: no other provider's clients, and no audit results they weren't told about.">◇</span></div>
      <h2 class="mt-0.5 text-2xl font-semibold text-slate-900">Your notes with ${ACC.app}</h2>
      <p class="text-slate-500">What ${ACC.app} has asked you, told you, and received from you.</p>
    </div>
    <p class="${CARD} text-slate-500" :class="v.provider.questions.length || v.provider.notices.length || v.provider.plans.length ? 'hidden' : ''">Nothing yet. ${ACC.app} will message you if it needs anything about your notes.</p>
    <template x-for="q in v.provider.questions" :key="q.key">
      <div :class="q.answer ? '${CARD}' : '${NEEDS}'">
        <div class="mb-1 text-[11px] font-semibold uppercase tracking-wide" :class="q.answer ? 'text-slate-500' : 'text-amber-700'" x-text="q.answer ? 'Answered ' + q.answeredAt : 'Needs you'"></div>
        <div class="font-medium text-slate-900" x-text="q.name"></div>
        <div class="text-slate-600" x-text="q.text"></div>
        <div class="mt-1 font-medium" :class="q.answer ? 'text-slate-900' : 'text-amber-700'" x-text="q.answer ? 'You answered: ' + q.answer : 'Answer it in the conversation.'"></div>
      </div>
    </template>
    <div class="${CARD}" :class="v.provider.notices.length ? '' : 'hidden'">
      <div class="${EYEBROW}">Notices</div>
      <ul class="mt-1 divide-y divide-slate-200">
        <template x-for="n in v.provider.notices" :key="n.at + n.text"><li class="flex gap-3 py-2.5"><span class="font-mono text-sm leading-6 text-slate-400" x-text="n.at"></span><span class="text-slate-700" x-text="n.text"></span></li></template>
      </ul>
    </div>
    <div class="${CARD}" :class="v.provider.plans.length ? '' : 'hidden'">
      <div class="${EYEBROW}">Support plans you sent</div>
      <ul class="mt-1 divide-y divide-slate-200">
        <template x-for="p in v.provider.plans" :key="p.at + p.name"><li class="py-2.5"><span class="font-medium text-slate-900" x-text="p.name"></span> <span class="text-slate-600" x-text="\`· \${p.file} · sent \${p.at}\${p.added.length ? ' · read by Tend: ' + p.added.join(', ') + ' added' : ''}\`"></span></li></template>
      </ul>
    </div>
    ${TRUST}
  </div>`

// The client's workspace: their plan and their care, in plain words.
const clientWorkspace = () => `
  <div class="mx-auto max-w-3xl space-y-5 px-6 py-5">
    <div>
      <div class="flex items-center gap-2"><span class="${EYEBROW}">Your care</span><span class="acc-note-mark" data-note="Invented. The client, or a family member, sees only their own plan and care, in plain words. Nothing about other clients, and no audit results.">◇</span></div>
      <h2 class="mt-0.5 text-2xl font-semibold text-slate-900" x-text="'Hello ' + v.client.first"></h2>
      <p class="text-slate-500">What your support plan covers, and the care recorded for you in October.</p>
    </div>
    <template x-for="q in v.client.questions.filter((x) => !x.answer)" :key="q.key">
      <div class="${NEEDS}">
        <div class="mb-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700">Needs you</div>
        <div class="text-slate-700" x-text="q.text"></div>
        <div class="mt-1 font-medium text-amber-700">Answer it in the conversation.</div>
      </div>
    </template>
    <div class="${CARD}">
      <div class="${EYEBROW}">What your plan covers</div>
      <ul class="mt-1 space-y-1 text-slate-700">
        <template x-for="svc in v.client.plan.services" :key="svc.name"><li><span class="font-medium text-slate-900" x-text="svc.name"></span><span class="text-slate-500" x-text="svc.sub ? ' · ' + svc.sub : ''"></span></li></template>
      </ul>
    </div>
    <div class="${CARD}">
      <div class="${EYEBROW}">Your care in October</div>
      <p class="mt-1 text-slate-500" :class="v.client.visits.length ? 'hidden' : ''">Your October care is still being checked.</p>
      <ul class="divide-y divide-slate-200">
        <template x-for="visit in v.client.visits" :key="visit.key">
          <li class="flex flex-wrap items-start justify-between gap-2 py-3">
            <span><span class="block font-medium text-slate-900" x-text="visit.date"></span><span class="block text-slate-600" x-text="visit.what"></span></span>
            <span :class="ACC.pill(visit.inPlan ? 'go' : 'neutral')" x-text="visit.inPlan ? 'In your plan' : 'Not in your plan yet'"></span>
          </li>
        </template>
      </ul>
      <p class="text-slate-600" :class="v.client.visits.length ? '' : 'hidden'" x-text="\`And \${v.client.others} other visits, all in your plan.\`"></p>
    </div>
    <div class="${CARD}" :class="v.client.questions.some((x) => x.answer) ? '' : 'hidden'">
      <div class="${EYEBROW}">What we asked you</div>
      <ul class="divide-y divide-slate-200">
        <template x-for="q in v.client.questions.filter((x) => x.answer)" :key="q.key">
          <li class="space-y-1 py-3"><div class="text-slate-600" x-text="q.text"></div><div class="font-medium text-slate-900" x-text="'You said: ' + q.answer"></div></li>
        </template>
      </ul>
    </div>
    <template x-for="a in v.client.requests" :key="a.id">
      <div class="${CARD}">
        <div class="${EYEBROW}">Sent for you</div>
        <p class="mt-1 text-slate-600" x-text="\`\${a.type} to \${a.to}, sent at \${a.time} because you asked.\`"></p>
        <div class="mt-2 space-y-2 border-l-2 border-slate-300 pl-3 text-slate-700"><template x-for="(line, i) in a.lines" :key="i"><p x-text="line"></p></template></div>
      </div>
    </template>
    ${TRUST}
  </div>`

// The browser: one window. Sign in as any of the three. The conversation with
// Tend is on the left, exactly as on the phone; what it is working on is on
// the right. Anything you can do in the conversation you can do here.
ACC.browserHtml = function () {
  const workspace = { auditor: auditorWorkspace, provider: providerWorkspace, client: clientWorkspace }
  return `
<div id="browser" class="mx-auto mt-6 max-w-6xl scroll-mt-14 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xl" :class="web ? '' : 'hidden'">
  <div class="flex items-center gap-3 border-b border-slate-200 bg-slate-100 px-4 py-2">
    <span class="flex gap-1.5"><span class="h-3 w-3 rounded-full bg-slate-300"></span><span class="h-3 w-3 rounded-full bg-slate-300"></span><span class="h-3 w-3 rounded-full bg-slate-300"></span></span>
    <span class="flex-1 truncate rounded-md bg-white px-3 py-1 text-xs text-slate-500" x-text="'tend.example' + (account ? '/' + { auditor: 'audit', provider: 'my-notes', client: 'my-care' }[account] : '/sign-in')"></span>
    <span class="acc-note-chip" data-note="Optional. The same account on a bigger screen: anyone can sign in, nobody has to. The conversation is the same one as on the phone, with what Tend is working on beside it. It shows the same moment as the phones.">◇ optional</span>
    <button class="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-200" @click="web = false">Close ✕</button>
  </div>

  <div class="h-[720px] bg-white text-[15px] leading-relaxed text-slate-900">
    <!-- Sign in -->
    <div class="h-full overflow-y-auto" :class="account ? 'hidden' : ''">
      <div class="mx-auto max-w-md px-4 py-20">
        <div class="flex flex-col items-center">
          ${ACC.logo('h-14 w-14 rounded-2xl')}
          <div class="mt-3 text-2xl font-semibold tracking-tight">${ACC.app}</div>
          <p class="text-slate-500">Sign in to see your side on a bigger screen.</p>
        </div>
        <div class="mt-6 space-y-2.5">
          ${ACCOUNTS.map(([key, who, s2]) => `
          <button class="flex w-full items-center justify-between rounded-2xl border border-dashed border-slate-400 px-4 py-3 text-left hover:border-solid hover:bg-slate-100" @click="account = '${key}'">
            <span><span class="block font-medium text-slate-900">${who}</span><span class="block text-sm text-slate-500">${sub(s2)}</span></span>
            <span class="text-slate-400">›</span>
          </button>`).join('')}
        </div>
        <p class="acc-note mt-5 text-sm">A stand-in for signing in. Pick an account to see what that person sees.</p>
      </div>
    </div>

    <!-- Signed in: the conversation on the left, the workspace on the right -->
    <div class="h-full flex-col" :class="account ? 'flex' : 'hidden'">
      <header class="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-2.5">
        <span class="flex items-center gap-2.5">${ACC.logo('h-8 w-8 rounded-lg')}<span class="text-lg font-semibold tracking-tight">${ACC.app}</span><span class="text-sm text-slate-500">Aged care compliance</span></span>
        <span class="flex items-center gap-3 text-sm">
          <span class="text-slate-500">Signed in as <span class="font-medium text-slate-800" x-text="{ auditor: 'Compliance auditor', provider: '${ACC.cast.provider}', client: '${ACC.nameOf(ACC.cast.clientPhone)}' }[account] || ''"></span></span>
          <button class="rounded-full bg-slate-200 px-3.5 py-1.5 font-medium text-slate-900 hover:bg-slate-300" @click="account = null">Sign out</button>
        </span>
      </header>
      ${ACCOUNTS.map(([key]) => `
      <div class="min-h-0 flex-1 grid-cols-[380px_minmax(0,1fr)]" :class="account === '${key}' ? 'grid' : 'hidden'">
        ${conversation(key)}
        <div class="relative min-h-0 overflow-y-auto" ${key === 'auditor' ? 'data-browser x-effect="follow()"' : ''}>
          ${workspace[key]()}
        </div>
      </div>`).join('')}
    </div>
  </div>
</div>`
}
