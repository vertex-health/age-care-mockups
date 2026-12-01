// Builds "the run at time t" from the one scripted day. Nothing on a screen is
// stored state: every view is a fold over the event log (shared/scenario.js).
//
// This file holds what every screen shares. Each screen's own view lives in
// shared/views/.
window.ACC = window.ACC || {}

ACC.sec = (at) => {
  const [h, m, s = 0] = at.split(':').map(Number)
  return h * 3600 + m * 60 + s
}
ACC.hhmm = (sec) => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
ACC.short = (at) => at.slice(0, 5)
const short = ACC.short

// One result per note, decided from its checks alone. The same order as the
// real status decider (packages/plan-audit/src/plan_audit/status_decider.py).
ACC.decide = (checks) => {
  const has = (...outcomes) => checks.some((c) => outcomes.includes(c.outcome))
  if (has('failed', 'unclear')) return 'needs_review'
  if (has('not_approved')) return 'not_approved'
  if (has('outside_plan_scope')) return 'outside_plan_scope'
  return has('passed') ? 'approved' : 'needs_review'
}

ACC.fold = function (events, t) {
  const s = {
    t, suggestion: null, run: null, notes: {}, questions: [], approvals: {}, planVersion: {},
    planChange: {}, recheck: {}, gaps: [], corrections: {}, log: [],
  }
  for (const e of events) {
    if (ACC.sec(e.at) > t) break
    s.log.push(e)
    apply(s, e)
  }
  return s
}

function apply(s, e) {
  switch (e.kind) {
    case 'suggested': s.suggestion = e; break
    case 'delegated': s.run = { delegatedAt: e.at }; break
    case 'planned': s.run.plannedAt = e.at; break
    case 'started': s.run.startedAt = e.at; break
    case 'finished': s.run.finishedAt = e.at; break
    case 'signed': s.run.signedAt = e.at; break
    case 'audited': {
      const before = s.notes[e.note]
      const result = ACC.decide(e.checks)
      // `was` is the result this run of the rules replaced, when it changed.
      s.notes[e.note] = { checks: e.checks, facts: e.facts, result, at: e.at, was: before && before.result !== result ? before.result : null }
      break
    }
    case 'asked': s.questions.push({ ...e, answer: null, chosen: null }); break
    case 'answered': {
      const q = s.questions.find((x) => x.id === e.id)
      q.answer = e
      q.chosen = e.pick
      q.answerText = q.options[e.pick].label
      break
    }
    case 'sent': s.approvals[e.approval] = { ...e, id: e.approval, state: 'sent', sentAt: e.at }; break
    case 'gap_recorded': s.gaps.push(e); break
    case 'plan_uploaded': s.planVersion[e.client] = 'new'; s.recheck[e.client] = true; break
    case 'plan_read': s.planChange[e.client] = { at: e.at, added: e.added, flipped: null }; break
    case 'rechecked': s.planChange[e.client].flipped = e.flipped; s.recheck[e.client] = false; break
    case 'corrected': s.corrections[e.note] = e; break
  }
}

// The next scripted action for one screen. `pick` returns that screen's
// {do, verb, avail, quiet} for an event, or null. Before its trigger has
// happened (`avail`) an action is only "coming up", so nothing is done early.
ACC.nextAction = function (s, pick) {
  for (const e of ACC.scenario) {
    if (ACC.sec(e.at) <= s.t) continue
    const a = pick(e)
    if (!a) continue
    const upcoming = a.avail && s.t < ACC.sec(a.avail)
    if (upcoming && a.quiet) continue
    return { e, ...a, state: upcoming ? 'upcoming' : 'due', availSec: a.avail && ACC.sec(a.avail), availTime: a.avail && short(a.avail) }
  }
  return null
}

// ---------- The run, shared by every screen ----------

ACC.runState = (s) => (!s.run ? 'none' : s.run.signedAt ? 'signed' : s.run.finishedAt ? 'finished' : 'running')

// The agent's plan: each step is pending, active or done.
// A step is pending, active, waiting or done. Chasing is `waiting` while the
// agent has asked someone and not yet heard back: it can't go on by itself.
// A step never fails; pass and fail belong to the notes.
ACC.planSteps = (s) => {
  const held = ACC.pauses(s).length > 0
  return ACC.cast.plan.map((p) => {
    const state = !s.run || !s.run.startedAt || s.t < ACC.sec(p.from) ? 'pending' : s.t < ACC.sec(p.to) ? 'active' : 'done'
    return { ...p, state: state === 'active' && p.id === 'chase' && held ? 'waiting' : state }
  })
}

// Everything the run is waiting on a person for, right now.
ACC.pauses = function (s) {
  const out = []
  for (const q of s.questions) {
    if (!q.answer) out.push({ client: q.client, who: q.to === 'provider' ? 'Service provider' : 'Client', what: q.waiting, since: short(q.at), asks: true })
  }
  for (const n of ACC.noteDefs) {
    const st = s.notes[n.id]
    if (!n.needsPerson || !st || st.result !== 'needs_review') continue
    out.push({ client: n.client, who: 'Compliance auditor', what: 'One note needs you: the service date', since: short(n.audits[0].at), asks: true })
  }
  return out
}

const frac = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)))
const emptyCounts = () => ({ needs_review: 0, not_approved: 0, outside_plan_scope: 0, approved: 0 })

// One client's row in the run: how far it has got and what it's waiting on.
function scriptedRow(s, id, pauses) {
  const c = ACC.cast.clients[id]
  const notes = ACC.notesOf(id)
  const [start, readEnd, checkEnd] = [c.start, c.readEnd, c.checkEnd].map(ACC.sec)
  const total = notes.length + c.others
  const counts = emptyCounts()
  counts.approved = Math.floor(c.others * frac(s.t, readEnd, checkEnd))
  for (const n of notes) if (s.notes[n.id]) counts[s.notes[n.id].result]++
  const pause = pauses.find((p) => p.client === id) || null
  const step = s.t < start ? 'queued' : pause ? 'waiting' : s.recheck[id] ? 'rechecking' : s.t < readEnd ? 'reading' : s.t < checkEnd ? 'checking' : 'done'
  return { id, name: ACC.nameOf(id), scripted: true, total, read: Math.floor(total * frac(s.t, start, readEnd)), counts, step, pause }
}

ACC.rows = function (s) {
  if (!s.run || !s.run.startedAt) return []
  const pauses = ACC.pauses(s)
  const rows = [...Object.keys(ACC.cast.clients).map((id) => scriptedRow(s, id, pauses)), ...ACC.mock.rows(s.t)]
  for (const r of rows) r.checked = ACC.results.reduce((n, k) => n + r.counts[k], 0)
  return rows
}

ACC.totals = function (rows) {
  const t = { clients: rows.length, done: 0, total: 0, read: 0, checked: 0, counts: emptyCounts() }
  for (const r of rows) {
    t.total += r.total; t.read += r.read; t.checked += r.checked
    if (r.step === 'done') t.done++
    for (const k of ACC.results) t.counts[k] += r.counts[k]
  }
  return t
}

// The event log's one line per event.
ACC.describe = function (e) {
  const who = e.client ? ACC.nameOf(e.client) : ''
  switch (e.kind) {
    case 'suggested': return `Agent offered ${e.options.length} things it could do for October`
    case 'delegated': return `Picked: "${ACC.cast.task}"`
    case 'planned': return `Agent replied with its plan: ${ACC.cast.plan.length} steps`
    case 'started': return 'Run started: 40 clients queued'
    case 'audited': return `${e.note} (${who}) checked: ${ACC.status.result[ACC.decide(e.checks)].label}`
    case 'held': return `Held a question about ${e.note} (${who}) for the provider, to send with the rest`
    case 'batched': return `Sent the ${e.to} ${e.questions} questions and ${e.notices} notice in one message`
    case 'told': return `Told the ${e.to} about ${who}`
    case 'asked': return `Asked the ${e.to}${e.note ? ` about ${e.note}` : ''} (${who}): ${e.options.length} options offered`
    case 'answered': return `The ${e.source} answered ${e.id}`
    case 'sent': return `${e.type} for ${who} sent to ${e.to}, approved by ${e.by}`
    case 'gap_recorded': return `Gap recorded for ${who}: ${e.service}, no October visits`
    case 'plan_uploaded': return `New support plan uploaded for ${who}`
    case 'plan_read': return `New plan read for ${who}: ${e.added.join(', ')} added; re-checking this client only`
    case 'rechecked': return `${who} re-checked: ${e.flipped.length} notes changed result`
    case 'corrected': return `${e.field} on ${e.note} corrected from ${e.from} to ${e.to}`
    case 'finished': return 'Run finished: evidence pack ready to sign'
    case 'signed': return 'Evidence pack signed'
    default: return e.kind
  }
}
