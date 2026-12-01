// The agent as an app on three people's phones: the compliance auditor, the
// service provider and the client. Each phone is one chat thread
// with the agent, and each thread is a view of the event log like every other
// screen: an event becomes a message on the phones it concerns.
//
// Message types:
//   me        what this person typed (optional `attach`)
//   agent     the agent talking to them; with `options`, choices they can tap
//   update    a small line: something they only need to know (runs of them
//             are folded into one `updates` group for showing)
//   plan      the agent's plan, with each step's live state
//   draft     a card: a request, shown exactly as it was sent
//   inspect   a card with a button, and a way to look closer inside the app
// `chip` adds a small design-note mark under the message.
window.ACC = window.ACC || {}

// What the app, and the agent in it, is called: a word for looking after someone.
ACC.app = 'Tend'

const stepFor = (who) => (e) => (e.step && e.step.who === who ? e.step : null)

const PEOPLE = ACC.people = {
  // `chat` is the line under "Agent" in that person's chat: what it is doing for them.
  auditor: { owner: 'Compliance auditor', sub: 'Primary aged care auditor', chat: () => `Auditing ${ACC.cast.period}`, pick: stepFor('auditor') },
  provider: { owner: 'Service provider', sub: () => ACC.cast.provider, chat: () => `Questions for ${ACC.cast.provider}`, pick: stepFor('provider') },
  client: { owner: 'Client', sub: () => ACC.nameOf(ACC.cast.clientPhone), chat: () => 'About your care', pick: stepFor('client') },
}

// The app's mark: an enso, a brush circle that doesn't quite close, in white
// on blue. shared/enso.png is the supplied brush painting (kept beside it as
// shared/enso-featured.png) with its ink turned white and its paper made clear.
ACC.logo = (cls) => `<span class="block ${cls}" style="background: url(shared/enso.png) center / contain no-repeat, linear-gradient(135deg, #4338ca, #0ea5e9)" aria-hidden="true"></span>`

const first = (id) => ACC.nameOf(id).split(' ')[0]
const INVENTED = {
  offer: ['invented', 'Invented. The agent offers what it could do next and the auditor taps one. They can still type something else.'],
  askProvider: ['invented', 'Invented. The agent asks the provider who wrote a note, about that note only, with likely answers to tap. The answer is kept with the note as evidence.'],
  batch: ['invented', 'Invented. Tend holds its questions for a provider until it has read all their notes, then sends them in one message. They still answer one at a time.'],
  askGap: ['invented', 'Invented. The audit today only checks the notes it is given. Here the agent notices planned care with no notes and asks the provider what happened.'],
  askClient: ['invented', 'Invented. The agent asks the client, or a family member, whether recorded care happened. Their answer is kept as evidence.'],
  clientApproves: ['invented', 'Invented. The plan is the client\'s, so a request to review it goes only on their say-so. Who receives it is made up.'],
  correct: ['invented', 'Invented. Today a fact the model misread can only be fixed by processing the document again. Here the agent shows what it saw and the auditor says what it reads.'],
  planByChat: ['invented', 'Invented. Today a support plan is uploaded on the client\'s page in the web app. Here the provider sends it to the agent like a message.'],
}

// The options the agent offered, and which one was tapped. `pick` puts the
// blue on the option the scripted day picks next.
const offer = (e, chosen, next, answers) => ({
  at: e.at, type: 'agent', text: e.text, options: e.options, chosen,
  pick: chosen == null && next && next.state === 'due' && answers(next.e) ? next.pick : null,
})

// One person's thread: every event that concerns them, in order.
function thread(s, who, next, totals) {
  const out = []
  const say = (m) => out.push(m)
  for (const e of s.log) {
    // A question the agent put to this person, and their answer.
    // A question the agent put to this person. Questions sent together are
    // shown one at a time: the next appears when the one before is answered.
    const ask = (q, at) => say({ ...offer(q, q.chosen, next, (n) => n.kind === 'answered' && n.id === q.id), at,
      count: q.batch ? `${q.batch.n} of ${q.batch.of}` : null,
      chip: who === 'client' ? INVENTED.askClient : q.note ? INVENTED.askProvider : INVENTED.askGap })
    if (e.kind === 'batched' && e.to === who) say({ at: e.at, type: 'agent', text: e.text, chip: INVENTED.batch })
    if (e.kind === 'asked' && e.to === who && !(e.batch && e.batch.n > 1)) ask(s.questions.find((x) => x.id === e.id), e.at)
    if (e.kind === 'answered' && e.source === who) {
      const q = s.questions.find((x) => x.id === e.id)
      say({ at: e.at, type: 'me', text: q.answerText })
      if (e.reply) say({ at: e.at, type: 'agent', text: e.reply })
      const after = q.batch && s.questions.find((x) => x.batch && x.to === who && x.batch.n === q.batch.n + 1)
      if (after) ask(after, e.at)
    }
    // Something the agent only needs this person to know, said to them directly.
    if (e.kind === 'told' && e.to === who) say({ at: e.at, type: 'agent', text: e.text })

    if (who === 'auditor') {
      switch (e.kind) {
        case 'suggested': say({ ...offer(e, s.run ? 0 : null, next, (n) => n.kind === 'delegated'), chip: INVENTED.offer }); break
        case 'delegated': say({ at: e.at, type: 'me', text: `${s.suggestion.options[0].label}. ${s.suggestion.options[0].detail}` }); break
        case 'planned': say({ at: e.at, type: 'plan', text: 'On it. Here is my plan:', after: 'I\'ll only interrupt you when I need a decision.' }); break
        // The agent may have misread a date. It shows what it saw and asks.
        case 'audited': {
          const n = ACC.noteDef(e.note)
          if (!n.needsPerson || e.at !== n.audits[0].at) break
          const fixed = s.corrections[n.id]
          say({ at: e.at, type: 'agent', scan: n.scan,
            text: `${ACC.nameOf(e.client)}: I read the service date on a handwritten note as ${n.dateWritten}, which is before ${first(e.client)}'s plan began. It may be my misreading, and I won't guess. What does it say?`,
            options: [{ label: `It says ${n.scan}` }, { label: `It says ${n.dateWritten}` }, { label: 'I can\'t tell' }],
            chosen: fixed ? 0 : null, starts: 'It says ',
            pick: !fixed && next && next.state === 'due' && next.e.kind === 'corrected' ? 0 : null,
            closer: { name: 'note', client: e.client, note: n.id },
            chip: INVENTED.correct })
          break
        }
        case 'corrected': say({ at: e.at, type: 'me', text: `It says ${e.to}` }); break
        case 'finished':
          say({ at: e.at, type: 'inspect', title: 'October audit finished',
            text: `${totals.checked.toLocaleString('en-AU')} notes across ${totals.clients} clients: ${totals.counts.approved.toLocaleString('en-AU')} approved, ${totals.counts.not_approved} not approved, ${totals.counts.outside_plan_scope} outside the plan, ${totals.counts.needs_review} still need review. The evidence pack is ready for you to sign.`,
            closer: { name: 'audit' }, label: 'Look through the audit first',
            verb: !s.run.signedAt && next && next.state === 'due' && next.e.kind === 'signed' ? next.verb : null,
            done: s.run.signedAt ? `You signed it at ${ACC.short(s.run.signedAt)}.` : null })
          break
      }
    }

    if (who === 'provider') {
      switch (e.kind) {
        case 'plan_uploaded': say({ at: e.at, type: 'me', text: e.step.say, attach: e.step.attach, chip: INVENTED.planByChat }); break
        case 'plan_read': say({ at: e.at, type: 'agent', text: `Read it, thank you. ${e.added.join(', ')} is now in ${first(e.client)}'s plan. I'll check his October notes against it.` }); break
      }
    }

    // The request the client approved, shown to them exactly as it went.
    if (who === 'client' && e.kind === 'sent' && e.client === ACC.cast.clientPhone) {
      say({ at: e.at, type: 'agent', text: 'I\'ve sent this for you. I\'ll tell you when they reply.', chip: INVENTED.clientApproves })
      say({ at: e.at, type: 'draft', id: e.approval, kind: e.type, name: ACC.nameOf(e.client), client: e.client, to: e.to, subject: e.subject, lines: e.lines, editedLine: null, state: 'sent', sentTime: ACC.short(e.at), canSend: false, verb: '' })
    }

    // A short update: something this person only needs to know.
    if (e.tells && e.tells[who]) say({ at: e.at, type: 'update', text: e.tells[who] })
  }
  return out
}

// The auditor's pinned strip: the run's state in one line.
function strip(s, rows, totals) {
  const state = ACC.runState(s)
  if (state === 'none' || !rows.length) return null
  const waiting = ACC.pauses(s).length
  const text = {
    running: `${totals.done} of ${totals.clients} clients done${waiting ? ` · ${waiting} waiting on ${waiting === 1 ? 'a person' : 'people'}` : ''}`,
    finished: 'Finished · evidence pack ready to sign',
    signed: `Signed at ${s.run.signedAt ? ACC.short(s.run.signedAt) : ''}`,
  }[state]
  return { text, tone: state === 'running' ? (waiting ? 'caution' : 'info') : state === 'finished' ? 'caution' : 'go', pct: Math.round((100 * totals.checked) / totals.total) }
}

// The phone's home screen: a notification when the agent has just said
// something to this person or is waiting on them, and a badge on the app.
const FRESH = 150   // a notification lingers this many scripted seconds once nothing is waiting
function home(s, phone, due) {
  const said = [...phone.thread].reverse().find((m) => m.type !== 'me' && m.type !== 'update')
  // Waiting on this person: an option or button the agent is holding for them,
  // or a card they haven't dealt with in the browser yet.
  const holding = (due && !phone.composer) || phone.thread.some((m) => m.type === 'draft' && m.state === 'waiting')
  const waiting = holding || phone.thread.some((m) => m.type === 'inspect' && !m.done) ? 1 : 0
  if (!said) return { notif: null, badge: 0 }
  const ago = s.t - ACC.sec(said.at)
  if (!waiting && ago > FRESH) return { notif: null, badge: 0 }
  const mins = Math.floor(ago / 60)
  const body = said.type === 'draft' ? (said.state === 'sent' ? `Your ${said.kind.toLowerCase()} has been sent to ${said.to}.` : `${said.kind} for ${said.name} is ready for you to check and send.`) : said.type === 'inspect' ? `${said.title}. ${said.text}` : said.text
  return { notif: { body, when: mins < 1 ? 'now' : mins < 60 ? `${mins}m ago` : `${Math.floor(mins / 60)}h ago` }, badge: waiting }
}

// Tidy a thread for showing: fold runs of updates into one group, put one
// timestamp where the time changes, and mark what has only just arrived.
function finish(thread, s) {
  const out = []
  for (const m of thread) {
    const last = out[out.length - 1]
    if (m.type !== 'update') out.push(m)
    else if (last && last.type === 'updates') { last.items.push(m); last.at = m.at }
    else out.push({ type: 'updates', first: m.at, at: m.at, items: [m] })
  }
  let prev = null
  out.forEach((m, i) => {
    const hm = ACC.short(m.at)
    m.stamp = m.type !== 'updates' && hm !== prev ? hm : null
    if (m.type !== 'updates') prev = hm
    m.fresh = s.t - ACC.sec(m.at) < 120
    // The agent is waiting on this person for this one.
    m.needsYou = (m.type === 'agent' && !!m.options && m.chosen == null) || (m.type === 'inspect' && !m.done) || (m.type === 'draft' && m.state === 'waiting')
    // A stable key per message, so scrubbing the clock back never hands one
    // message's element to a different kind of message.
    m.key = `${m.first || m.at}|${m.type}|${m.id || ''}|${i}`
  })
  return out
}

ACC.phonesView = function (s, audit) {
  const { rows, totals } = audit
  const phones = {}
  for (const [key, p] of Object.entries(PEOPLE)) {
    const next = ACC.nextAction(s, p.pick)
    const due = next && next.state === 'due'
    phones[key] = {
      next,
      // What the scripted day has this person send next, ready in the composer.
      composer: due && next.say ? { text: next.say, attach: next.attach || null } : null,
      skip: next && !due ? next : null,
      thread: thread(s, key, next, totals),
      strip: key === 'auditor' ? strip(s, rows, totals) : null,
    }
    Object.assign(phones[key], home(s, phones[key], due))
    phones[key].thread = finish(phones[key].thread, s)
    // How much there is to read, counting each folded update: a thread scrolls
    // to its newest message only when this grows, never on every tick.
    phones[key].size = phones[key].thread.reduce((n, m) => n + (m.items ? m.items.length : 1), 0)
  }
  return { phones, steps: audit.steps }
}

// The auditor's screens inside the app: the audit, a client, a note. Reached
// from the chat, with a back arrow each time. They read the same model as the
// browser (shared/views/web.js).
function auditorScreensHtml() {
  const card = 'rounded-3xl bg-slate-100 p-4'
  const label = 'text-[11px] font-medium uppercase tracking-wide text-slate-500'
  const row = 'flex w-full items-center justify-between gap-2 py-2.5 text-left'
  return `
    <div class="acc-screen min-h-0 flex-1 flex-col bg-white text-slate-900" :class="isOpen('auditor') && top() ? 'flex' : 'hidden'">
      <div class="${ACC.cls.phoneStatus}"><span class="font-mono" x-text="ACC.hhmm(t)"></span><span class="h-5 w-20 rounded-full bg-slate-900"></span><span>5G</span></div>
      <div class="flex shrink-0 items-center gap-3 px-3 pb-2.5 pt-1">
        <button class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-200 text-xl leading-none text-slate-800 hover:bg-slate-300" @click="back()" aria-label="Back">‹</button>
        <div class="min-w-0 flex-1 truncate text-[17px] font-semibold text-slate-900" x-text="screenTitle()"></div>
        <span class="acc-note-mark" data-note="Invented. Looking closer happens inside the app: the audit, a client, a note. The browser shows the same things on a bigger screen, for anyone who wants it.">◇</span>
      </div>

      <div class="${ACC.cls.phoneScreen} space-y-3 px-3 py-3 text-[15px] leading-snug" x-effect="nav.length; $el.scrollTop = 0">
        <!-- The audit -->
        <div :class="top()?.name === 'audit' ? 'space-y-3' : 'hidden'">
          <div class="${card}">
            <div class="flex items-center justify-between gap-2"><span class="${label}" x-text="ACC.cast.period"></span><span :class="ACC.pill(v.audit.status.tone)" x-text="v.audit.status.label"></span></div>
            <div class="mt-1 text-base font-medium text-slate-900" x-text="v.audit.ready ? \`\${v.audit.totals.checked.toLocaleString('en-AU')} notes, \${v.audit.totals.clients} clients\` : \`\${v.audit.totals.done} of \${v.audit.totals.clients || 40} clients done\`"></div>
            <div class="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
              <template x-for="tile in v.audit.tiles" :key="tile.key">
                <div><div class="text-2xl font-semibold leading-none" :class="tile.n ? tile.ink : 'text-slate-300'" x-text="tile.n.toLocaleString('en-AU')"></div><div class="mt-0.5 text-xs text-slate-600" x-text="tile.label"></div></div>
              </template>
            </div>
          </div>

          <div class="${card} ring-1 ring-amber-400/70" :class="v.audit.pauses.length ? '' : 'hidden'">
            <div class="${label}">Waiting on a person</div>
            <ul class="mt-1 divide-y divide-slate-200">
              <template x-for="p in v.audit.pauses" :key="p.client + p.who">
                <li class="py-2"><div class="font-medium text-slate-900" x-text="p.name"></div><div class="text-slate-700" x-text="p.who + ': ' + p.what.toLowerCase() + ', since ' + p.since"></div></li>
              </template>
            </ul>
          </div>

          <div class="${card}" :class="v.audit.gaps.length || v.audit.requests.length ? '' : 'hidden'">
            <div class="${label}">Findings</div>
            <ul class="mt-1 divide-y divide-slate-200">
              <template x-for="g in v.audit.gaps" :key="g.client + g.service"><li class="py-2"><div class="font-medium text-slate-900" x-text="g.name"></div><div class="text-slate-700" x-text="'Planned care not delivered: ' + g.service"></div></li></template>
              <template x-for="r in v.audit.requests" :key="r.id"><li class="py-2"><div class="font-medium text-slate-900" x-text="r.name"></div><div class="text-slate-700" x-text="r.type + ' sent at ' + r.time + ', approved by ' + r.by"></div></li></template>
            </ul>
          </div>

          <div class="${card}">
            <div class="${label}" x-text="v.audit.attention.length ? 'Worth a look · ' + v.audit.attention.length : 'Clients'"></div>
            <p class="mt-1 text-slate-600" :class="v.audit.rows.length ? 'hidden' : ''">The audit has not started.</p>
            <p class="mt-1 text-slate-600" :class="v.audit.rows.length && !v.audit.attention.length ? '' : 'hidden'">Nothing needs a look right now.</p>
            <ul class="divide-y divide-slate-200">
              <template x-for="r in v.audit.attention" :key="r.id">
                <li><button class="${row}" @click="go({ name: 'client', client: r.id })">
                  <span class="min-w-0"><span class="block truncate font-medium text-slate-900" x-text="r.name"></span><span class="block truncate text-xs text-slate-600" x-text="r.why"></span></span>
                  <span class="shrink-0 text-slate-500">›</span>
                </button></li>
              </template>
            </ul>
            <button class="mt-1 w-full rounded-lg bg-slate-200 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-300" :class="v.audit.rest.length ? '' : 'hidden'" @click="allClients = !allClients" x-text="allClients ? 'Hide the others' : v.audit.restLine"></button>
            <ul class="divide-y divide-slate-200" :class="allClients ? '' : 'hidden'">
              <template x-for="r in v.audit.rest" :key="r.id">
                <li><button class="${row}" :class="r.scripted ? '' : 'cursor-default'" :disabled="!r.scripted" @click="go({ name: 'client', client: r.id })">
                  <span class="min-w-0 truncate" :class="r.scripted ? 'font-medium text-slate-900' : 'text-slate-600'" x-text="r.name"></span>
                  <span class="flex shrink-0 items-center gap-1.5 text-xs text-slate-600"><span x-text="ACC.status.step[r.step].label"></span><span class="text-slate-500" :class="r.scripted ? '' : 'invisible'">›</span></span>
                </button></li>
              </template>
            </ul>
          </div>
        </div>

        <!-- One client -->
        <template x-for="c in (top()?.name === 'client' && phoneClient() ? [phoneClient()] : [])" :key="c.id">
          <div class="space-y-3">
            <div class="${card}">
              <div class="flex items-center justify-between gap-2"><span class="${label}" x-text="c.id"></span><span :class="ACC.pill(c.step.tone)" x-text="c.step.label"></span></div>
              <div class="mt-1 text-slate-700" x-text="c.row ? \`\${c.row.read} of \${c.row.total} October notes read, \${c.row.checked} checked.\` : 'The October audit has not started.'"></div>
            </div>
            <template x-for="g in c.gaps" :key="g.service"><div class="${card} ring-1 ring-amber-400/70"><div class="font-medium text-slate-900">Planned care not delivered</div><div class="text-slate-700" x-text="g.service + '. ' + g.text"></div></div></template>
            <template x-for="a in c.requests" :key="a.id"><div class="${card}"><div class="font-medium text-slate-900" x-text="a.type + ' sent'"></div><div class="text-slate-700" x-text="\`To \${a.to} at \${a.time}, approved by \${a.by}.\`"></div></div></template>
            <div class="${card}">
              <div class="${label}">Notes</div>
              <ul class="divide-y divide-slate-200">
                <template x-for="n in c.notes" :key="n.id">
                  <li><button class="${row}" :disabled="!n.st" @click="go({ name: 'note', client: c.id, note: n.id })">
                    <span class="min-w-0"><span class="block truncate font-medium text-slate-900" x-text="n.date"></span><span class="block truncate text-xs text-slate-600" x-text="n.service"></span></span>
                    <span class="flex shrink-0 items-center gap-1.5"><span :class="n.badge ? ACC.pill(n.badge.tone) : 'text-xs text-slate-500'" x-text="n.badge ? n.badge.label : 'Not checked yet'"></span><span class="text-slate-500" :class="n.st ? '' : 'invisible'">›</span></span>
                  </button></li>
                </template>
              </ul>
              <div class="mt-1 text-xs text-slate-600" x-text="\`\${c.others} of \${c.othersTotal} other notes checked: all approved.\`"></div>
            </div>
            <div class="${card}">
              <div class="${label}" x-text="'Support plan · generated ' + c.plan.generated"></div>
              <ul class="mt-1 space-y-1">
                <template x-for="svc in c.plan.services" :key="svc.name"><li><span class="font-medium text-slate-900" x-text="svc.name"></span> <span class="text-slate-600" x-text="[svc.sub, svc.every].filter(Boolean).join(' · ')"></span> <span :class="svc.added ? ACC.pill('go') : 'hidden'">Added</span></li></template>
              </ul>
              <div class="mt-2 text-slate-700" :class="c.change ? '' : 'hidden'" x-text="c.change ? \`New plan read at \${c.change.time}: \${c.change.added.join(', ')} added. \${c.change.flipped ? c.change.flipped.length + ' notes changed to Approved.' : 'Checking again now.'}\` : ''"></div>
            </div>
          </div>
        </template>

        <!-- One note -->
        <template x-for="n in (top()?.name === 'note' && phoneNote() ? [phoneNote()] : [])" :key="n.id">
          <div class="space-y-3">
            <div class="${card}">
              <div class="flex items-start justify-between gap-2">
                <span class="min-w-0 break-words font-medium text-slate-900" x-text="n.file"></span>
                <span class="flex shrink-0 flex-col items-end gap-1"><span :class="n.badge ? ACC.pill(n.badge.tone) : 'hidden'" x-text="n.badge?.label"></span><span class="text-[11px] text-slate-500 line-through" :class="n.was ? '' : 'hidden'" x-text="n.was?.label"></span></span>
              </div>
              <div class="mt-2 text-slate-800"><span class="font-medium" x-text="n.service"></span> — <span x-text="n.description"></span></div>
              <blockquote class="mt-1.5 border-l-2 border-slate-400 pl-2.5 italic text-slate-700" x-text="'“' + n.quote + '”'"></blockquote>
              <dl class="mt-2.5 space-y-0.5 text-[13px] text-slate-700">
                <div><dt class="inline text-slate-500">Client named </dt><dd class="inline" x-text="phoneClient()?.name"></dd></div>
                <div><dt class="inline text-slate-500">Date as written </dt><dd class="inline" x-text="n.st?.facts?.date"></dd></div>
                <div><dt class="inline text-slate-500">Provider named </dt><dd class="inline" x-text="n.st?.facts?.provider || 'not stated'"></dd></div>
              </dl>
            </div>

            <div class="${card} ring-1 ring-amber-400/70" :class="n.stopped ? '' : 'hidden'">
              <div class="font-medium text-slate-900">${ACC.app} stopped here and won't guess</div>
              <div class="text-slate-700">Answer it in the chat.</div>
              <div class="mt-2 grid grid-cols-2 gap-2">
                <div><div class="${label}">The scan</div><div class="mt-0.5 rounded-lg bg-slate-200 px-2.5 py-1.5 font-serif text-base italic text-slate-800">Date: <span x-text="n.scan"></span></div></div>
                <div><div class="${label}">What it read</div><div class="mt-0.5 rounded-lg bg-slate-200 px-2.5 py-1.5 font-mono text-sm text-slate-900" x-text="n.dateWritten"></div></div>
              </div>
            </div>
            <div class="${card} text-slate-700" :class="n.correction ? '' : 'hidden'" x-text="n.correction ? \`\${n.correction.field} corrected from \${n.correction.from} to \${n.correction.to} by you at \${ACC.short(n.correction.at)}. The rules then ran again.\` : ''"></div>
            <div class="${card}" :class="n.question ? '' : 'hidden'">
              <div class="${label}">Asked of the provider</div>
              <div class="mt-1 text-slate-800" x-text="n.question?.text"></div>
              <div class="mt-1 font-medium" :class="n.question?.answer ? 'text-slate-900' : 'text-amber-700'" x-text="n.question?.answer ? 'Answered ' + ACC.short(n.question.answer.at) + ': ' + n.question.answerText : 'No answer yet.'"></div>
            </div>

            <div class="${card}">
              <div class="${label}">The six checks</div>
              <ul class="mt-1 divide-y divide-slate-200">
                <template x-for="ch in n.checks" :key="ch.rule">
                  <li class="py-2">
                    <div class="flex items-center justify-between gap-2"><span class="text-slate-900" x-text="ch.label"></span><span class="shrink-0 font-medium" :class="ch.out.ink" x-text="ch.out.label"></span></div>
                    <div class="text-[13px] text-slate-600" :class="ch.outcome === 'passed' ? 'hidden' : ''" x-text="ch.why"></div>
                  </li>
                </template>
              </ul>
              <div class="mt-1 text-xs text-slate-500">A check that passed shows no reason here. The browser shows every reason.</div>
            </div>
          </div>
        </template>
      </div>
    </div>`
}

// The conversation itself: the messages and the composer. The phone and the
// browser both show these, so the same account reads the same on either.
// `look` is what "Look closer" does there: open a screen in the app, or bring
// the thing into view in the browser's workspace.
ACC.chatParts = function (key, look) {
  const P = `v.phones.${key}`
  const fs = 'text-[15px] leading-relaxed'
  const small = 'text-[13px] leading-snug'
  const card = `max-w-[92%] rounded-3xl rounded-bl-lg bg-slate-100 px-4 py-3 ${fs} text-slate-900`
  const needs = `min-w-0 flex-1 rounded-3xl bg-slate-100 px-4 py-3.5 ring-1 ring-amber-400/70 ${fs} text-slate-900`
  const needsLabel = `<div class="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700">Needs you<span x-show="m.count" x-text="' · ' + m.count"></span></div>`
  const dots = `<template x-if="m.fresh"><div class="acc-dots absolute left-0 top-0 flex items-center gap-1 rounded-3xl bg-slate-100 px-4 py-3.5"><i></i><i></i><i></i></div></template>`
  // A design note sits beside the message as a small violet mark, not under it.
  const mark = `<template x-if="m.chip"><span class="acc-note-mark shrink-0" :data-note="m.chip[1]">◇</span></template>`
  const closer = `<template x-if="m.closer"><button class="mt-2.5 block ${small} font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-slate-900" @click="${look}" x-text="(m.label || 'Look closer') + ' ›'"></button></template>`
  return {
    thread: `
        <template x-if="!${P}.thread.length"><div class="pt-16 text-center ${small} text-slate-400">No messages yet today.</div></template>
        <template x-for="m in ${P}.thread" :key="m.key">
          <div>
            <template x-if="m.stamp"><div class="pb-2.5 text-center text-[11px] font-medium text-slate-400" x-text="m.stamp"></div></template>

            <template x-if="m.type === 'me'">
              <div class="flex items-end justify-end gap-1.5" :class="m.fresh ? 'acc-pop' : ''">
                ${mark}
                <div class="max-w-[85%] rounded-3xl rounded-br-lg bg-blue-600 px-4 py-2.5 ${fs} text-white">
                  <template x-if="m.attach"><div class="mb-1.5 flex items-center gap-2 rounded-xl bg-white/15 px-2.5 py-1.5 text-xs"><span class="rounded bg-white/25 px-1 py-0.5 text-[9px] font-semibold">PDF</span><span x-text="m.attach"></span></div></template>
                  <span x-text="m.text"></span>
                </div>
              </div>
            </template>

            <template x-if="m.type === 'agent'">
              <div class="relative">
                ${dots}
                <div class="flex items-end gap-1.5" :class="m.fresh ? 'acc-late' : ''">
                  <div :class="m.needsYou ? '${needs}' : '${card}'">
                    <template x-if="m.needsYou">${needsLabel}</template>
                    <span x-text="m.text"></span>
                    <template x-if="m.scan"><span class="mt-2.5 block rounded-xl bg-slate-200 px-3.5 py-2 font-serif text-xl italic text-slate-800">Date: <span x-text="m.scan"></span></span></template>
                    <template x-if="m.options && m.chosen == null">
                      <div class="mt-3 space-y-2">
                        <template x-for="(o, j) in m.options || []" :key="j">
                          <button class="block w-full rounded-xl border px-3.5 py-2.5 text-left ${fs}"
                                  :class="m.pick === j ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-500' : 'border-dashed border-slate-400 text-slate-700'"
                                  :disabled="m.pick !== j" @click="jumpTo(${P}.next.e); cancelDraft('${key}')">
                            <span x-text="o.label"></span>
                            <span x-show="o.detail" class="block ${small}" :class="m.pick === j ? 'text-blue-100' : 'text-slate-500'" x-text="o.detail"></span>
                          </button>
                        </template>
                        <button class="block ${small} font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-slate-900" @click="startDraft('${key}', m.starts || '', $event)">Something else? Type it ›</button>
                      </div>
                    </template>
                    ${closer}
                  </div>
                  ${mark}
                </div>
              </div>
            </template>

            <template x-if="m.type === 'updates'">
              <div x-data="{ more: false }" class="border-l-2 border-slate-200 pl-3 ${small} text-slate-500" :class="m.fresh ? 'acc-pop' : ''">
                <template x-if="m.items.length > 1"><button class="mb-1 font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-slate-900" @click="more = !more" x-text="more ? 'Hide earlier updates' : (m.items.length - 1) + (m.items.length > 2 ? ' earlier updates' : ' earlier update')"></button></template>
                <template x-for="(u, j) in (more ? m.items : m.items.slice(-1))" :key="u.at + '|' + j">
                  <div class="py-0.5"><span class="font-medium text-slate-400" x-text="ACC.short(u.at)"></span> <span x-text="u.text"></span></div>
                </template>
              </div>
            </template>

            <template x-if="m.type === 'plan'">
              <div class="relative">
                ${dots}
                <div class="${card}" :class="m.fresh ? 'acc-late' : ''">
                  <div x-text="m.text"></div>
                  <ol class="my-2.5 space-y-2">
                    <template x-for="p in v.steps" :key="p.id">
                      <li class="flex items-start gap-2.5">
                        <span class="mt-[9px] h-2 w-2 shrink-0 rounded-full" :class="{ done: 'bg-emerald-500', active: 'bg-emerald-300 animate-pulse', waiting: 'bg-amber-400', pending: 'bg-slate-300' }[p.state]"></span>
                        <span :class="p.state === 'pending' ? 'text-slate-500' : ''"><span x-text="p.label"></span><span x-show="p.state === 'waiting'" class="block text-xs text-amber-700">Waiting on a person</span></span>
                      </li>
                    </template>
                  </ol>
                  <div x-text="m.after"></div>
                </div>
              </div>
            </template>

            <template x-if="m.type === 'draft'">
              <div class="rounded-3xl bg-slate-100 px-4 py-3.5" :class="m.needsYou ? 'ring-1 ring-amber-400/70' : ''">
                <div class="flex items-center justify-between gap-2">
                  <div class="${fs} font-medium text-slate-900" x-text="m.kind"></div>
                  <span :class="ACC.pill({ waiting: 'caution', sent: 'go', replaced: 'quiet' }[m.state])" x-text="{ waiting: 'Waiting for you', sent: 'Sent ' + m.sentTime, replaced: 'Replaced' }[m.state]"></span>
                </div>
                <div class="mt-1 ${small} text-slate-500">To <span class="text-slate-700" x-text="m.to"></span></div>
                <div class="mt-2.5 space-y-2 border-l-2 border-slate-300 pl-3 ${small} text-slate-700">
                  <template x-for="(line, j) in m.lines || []" :key="j"><p x-text="line"></p></template>
                </div>
              </div>
            </template>

            <template x-if="m.type === 'inspect'">
              <div class="relative">
                ${dots}
                <div :class="m.fresh ? 'acc-late' : ''">
                  <div :class="m.needsYou ? '${needs}' : '${card}'">
                    <template x-if="m.needsYou">${needsLabel}</template>
                    <div class="font-medium text-slate-900" x-text="m.title"></div>
                    <div class="mt-1" x-text="m.text"></div>
                    <template x-if="m.done"><div class="mt-2 ${small} font-medium text-emerald-700" x-text="m.done"></div></template>
                    <template x-if="m.verb"><button class="mt-3 block w-full rounded-xl bg-blue-600 px-3.5 py-2.5 text-center ${fs} font-medium text-white hover:bg-blue-500" @click="jumpTo(${P}.next.e)" x-text="m.verb"></button></template>
                    ${closer}
                  </div>
                </div>
              </div>
            </template>
          </div>
        </template>
`,
    composer: `
        <template x-if="${P}.skip">
          <div class="mb-2 flex justify-center"><button class="${ACC.skipCls} !py-1 !text-xs ring-1 ring-slate-300" @click="t = ${P}.skip.availSec" x-html="ACC.skipLabel(${P}.skip.availTime)"></button></div>
        </template>
        <div class="flex items-end gap-2 rounded-[26px] bg-slate-100 py-1.5 pl-3 pr-1.5" :class="${P}.composer ? 'ring-1 ring-blue-500' : draft.${key} != null ? 'bg-white ring-1 ring-slate-400' : ''">
          <span class="grid h-9 w-7 shrink-0 place-items-center text-slate-500"><svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span>
          <div class="min-w-0 flex-1 py-1.5 ${fs}" :class="${P}.composer ? 'text-slate-900' : 'text-slate-400'">
            <template x-if="${P}.composer && ${P}.composer.attach"><div class="mb-1 flex items-center gap-2 rounded-xl bg-slate-200 px-2.5 py-1.5 text-xs text-slate-800"><span class="rounded bg-slate-400 px-1 py-0.5 text-[9px] font-semibold">PDF</span><span x-text="${P}.composer.attach"></span></div></template>
            <template x-if="!${P}.composer && draft.${key} != null"><input data-draft class="w-full bg-transparent text-slate-900 outline-none placeholder:text-slate-400" x-model="draft.${key}" placeholder="Type your answer" aria-label="Your answer"></template>
            <span :class="!${P}.composer && draft.${key} != null ? 'hidden' : ''" x-text="${P}.composer ? ${P}.composer.text : 'Message'"></span>
          </div>
          <button class="grid h-9 w-9 shrink-0 place-items-center rounded-full text-base font-semibold" :class="${P}.composer ? 'bg-blue-600 text-white hover:bg-blue-500' : draft.${key} != null ? 'bg-slate-300 text-white' : 'text-slate-500'" :disabled="!${P}.composer" @click="jumpTo(${P}.next.e)" aria-label="Send">
            <span :class="${P}.composer || draft.${key} != null ? '' : 'hidden'">↑</span>
            <svg :class="${P}.composer || draft.${key} != null ? 'hidden' : ''" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>
          </button>
        </div>
        <template x-if="!${P}.composer && draft.${key} != null">
          <div class="mt-1.5 flex items-start justify-between gap-3 px-2 text-xs text-slate-500">
            <span><span class="acc-note-mark" data-note="You can type any answer, as you could in the real app. This hour is scripted, so a typed answer can't be sent here.">◇</span> Typing your own answer isn't in the scripted hour. Tap the blue option to carry on.</span>
            <button class="shrink-0 font-medium text-slate-700 underline decoration-slate-300 underline-offset-4" @click="cancelDraft('${key}')">Cancel</button>
          </div>
        </template>
`,
  }
}

// One phone's markup. `key` is 'auditor', 'provider' or 'client'; everything reads
// from v.phones[key]. All three phones look the same.
//
// The app is light, with large type. The agent speaks in one generous card;
// what it offers sits inside that card as outlined choices. Blue is you: the
// choice the scripted day has you make next, and what you have already said.
ACC.phoneHtml = function (key) {
  const P = `v.phones.${key}`
  const small = 'text-[13px] leading-snug'
  const { thread, composer } = ACC.chatParts(key, 'go(m.closer)')
  const round = 'grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-200 text-slate-800 hover:bg-slate-300'
  return `
<div class="flex shrink-0 snap-center flex-col items-center gap-2">
  <div class="text-center leading-tight"><div class="text-sm font-medium text-slate-700">${PEOPLE[key].owner}'s phone</div><div class="text-xs text-slate-500">${typeof PEOPLE[key].sub === 'function' ? PEOPLE[key].sub() : PEOPLE[key].sub}</div></div>
  <div class="${ACC.cls.phoneFrame}">
    <!-- Home screen: the time, the one app, and a notification when the agent has something -->
    <div class="relative min-h-0 flex-1 flex-col bg-gradient-to-b from-sky-400 via-indigo-400 to-indigo-600 text-white" :class="isOpen('${key}') ? 'hidden' : 'flex'">
      <div class="${ACC.cls.phoneStatus}"><span class="font-mono" x-text="ACC.hhmm(t)"></span><span class="h-5 w-20 rounded-full bg-black"></span><span>5G</span></div>
      <template x-if="${P}.notif">
        <button class="acc-drop absolute inset-x-2.5 top-9 z-10 flex items-start gap-2.5 rounded-2xl bg-white/95 p-3 text-left text-slate-900 shadow-xl hover:bg-white" @click="openPhone('${key}')">
          ${ACC.logo('h-9 w-9 shrink-0 rounded-[10px]')}
          <span class="min-w-0 flex-1">
            <span class="flex items-center justify-between text-[11px] text-slate-500"><span class="font-semibold uppercase tracking-wide">${ACC.app}</span><span x-text="${P}.notif?.when"></span></span>
            <span class="block text-[13px] font-semibold leading-tight">${PEOPLE[key].chat()}</span>
            <span class="block text-[13px] leading-snug text-slate-700" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden" x-text="${P}.notif?.body"></span>
          </span>
        </button>
      </template>
      <div class="pt-32 text-center">
        <div class="text-sm font-medium text-white/90">Tuesday 3 November</div>
        <div class="text-7xl font-light leading-none tracking-tight" x-text="ACC.hhmm(t)"></div>
      </div>
      <div class="mt-auto px-5 pb-5 text-center text-[11px]">
        <button class="flex w-[60px] flex-col items-center gap-1" @click="openPhone('${key}')" aria-label="Open the agent app">
          <span class="relative block h-[60px] w-[60px]">${ACC.logo('h-[60px] w-[60px] rounded-[15px] shadow-lg')}
            <template x-if="${P}.badge"><span class="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[11px] font-semibold" x-text="${P}.badge"></span></template>
          </span>
          <span class="whitespace-nowrap font-medium">${ACC.app}</span>
        </button>
      </div>
      <div class="px-4 pb-4 text-center">
        <div class="h-5"><template x-if="${P}.notif"><span class="acc-note-chip !border-white/70 !text-white" data-note="Tap the notification, or the app, to open the chat with the agent. Opening the app is not a scripted event: it doesn't move the clock.">◇ tap the notification to open</span></template></div>
        <div class="mx-auto mt-3 h-1 w-28 rounded-full bg-white/70"></div>
      </div>
    </div>

    <!-- The app: one chat thread with the agent -->
    <div data-chat class="acc-screen min-h-0 flex-1 flex-col bg-white text-slate-900" :class="isOpen('${key}') && !${key === 'auditor' ? 'top()' : 'false'} ? 'flex' : 'hidden'">
      <div class="${ACC.cls.phoneStatus}"><span class="font-mono" x-text="ACC.hhmm(t)"></span><span class="h-5 w-20 rounded-full bg-slate-900"></span><span>5G</span></div>

      <!-- Who you're talking to, centred: the agent and what it is doing for you -->
      <div class="grid shrink-0 grid-cols-[1fr_auto_1fr] items-start px-3 pb-2 pt-1">
        <button class="${round} justify-self-start text-xl leading-none" @click="closePhone('${key}')" aria-label="Back to the home screen">‹</button>
        <div class="flex min-w-0 flex-col items-center">
          ${ACC.logo('h-11 w-11 rounded-full')}
          <span class="-mt-2 rounded-full bg-slate-200 px-3 py-0.5 text-[13px] font-semibold text-slate-900 ring-2 ring-white">${ACC.app}</span>
          <span class="mt-1 truncate text-[11px] text-slate-500">${PEOPLE[key].chat()}</span>
        </div>
        ${key === 'auditor'
          ? `<button class="h-10 shrink-0 justify-self-end rounded-full bg-slate-200 px-3.5 text-[13px] font-medium text-slate-900 hover:bg-slate-300" @click="go({ name: 'audit' })">Audit</button>`
          : `<span></span>`}
      </div>

      <template x-if="${P}.strip">
        <button class="mx-3 mb-1 block shrink-0 rounded-2xl bg-slate-100 px-3.5 py-2.5 text-left hover:bg-slate-200" @click="go({ name: 'audit' })">
          <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
            <span class="whitespace-nowrap font-medium text-slate-800">October audit <span class="text-slate-500">›</span></span>
            <span :class="ACC.pill(${P}.strip?.tone || 'quiet')" x-text="${P}.strip?.text"></span>
          </div>
          <div class="mt-2 h-1 rounded-full bg-slate-200"><div class="h-1 rounded-full bg-slate-700" :style="\`width: \${${P}.strip?.pct || 0}%\`"></div></div>
        </button>
      </template>

      <div class="${ACC.cls.phoneScreen} space-y-3.5 px-3 py-2" x-effect="stick($el, ${P}.size + '|' + isOpen('${key}') + '|' + nav.length + '|' + (draft.${key} != null))">
${thread}
      </div>

      <!-- The composer: one pill -->
      <div class="shrink-0 px-3 pb-3 pt-2">
${composer}
      </div>
    </div>
    ${key === 'auditor' ? auditorScreensHtml() : ''}
  </div>
</div>`
}
