// Tend's audit-wide page, shown inside AlayaCare as a connected third-party app
// from the Apps section of the icon rail. It reads the audit model the browser view builds (ACC.auditModel in
// shared/views/web.js) at the shared clock, so it stays in step with the phones.
// The auditor sees the whole audit; the provider only the questions waiting for
// them; the family portal has no such page.
window.ACC = window.ACC || {}

// Wrapped so its helpers don't collide with the other classic scripts' top-level names.
;(() => {
  const PAUSE_OWNER = { auditor: 'Compliance auditor', provider: 'Service provider' }
  const STEP_BAR = { done: 'bg-emerald-500', active: 'bg-emerald-300 animate-pulse', waiting: 'bg-amber-400', pending: 'bg-slate-300' }
  const STEP_LABEL = { done: 'Done', active: 'In progress', waiting: 'Waiting on a person', pending: 'Not started' }

  ACC.alayacareAuditView = function (s, audit) {
    const next = ACC.nextAction(s, ACC.people.auditor.pick)
    const due = next && next.state === 'due' ? next : null
    return {
      offer: _offer(s, audit, due),
      sign: _sign(s, audit, due),
      waiting: { auditor: _waitingFor(audit, 'auditor'), provider: _waitingFor(audit, 'provider').filter((p) => p.mine) },
      findings: _findings(audit),
    }
  }

  // `style` carries the AlayaCare view's card and section classes, so both pages share one look.
  ACC.alayacareAuditHtml = (style) => `
    <div class="h-full overflow-y-auto p-5">
      <div class="mx-auto max-w-4xl space-y-3">
        ${_auditorPageHtml(style)}
        ${_providerPageHtml(style)}
      </div>
    </div>`

  function _offer(s, audit, due) {
    if (audit.state !== 'none') return null
    const pick = due && due.e.kind === 'delegated' ? due.pick : null
    return {
      text: s.suggestion ? s.suggestion.text : null,
      options: s.suggestion ? s.suggestion.options : [],
      pick,
      next: pick != null ? due.e : null,
    }
  }

  function _sign(s, audit, due) {
    if (!audit.ready) return null
    const signable = due && due.e.kind === 'signed'
    return {
      signedAt: s.run.signedAt ? ACC.short(s.run.signedAt) : null,
      finishedAt: ACC.short(s.run.finishedAt),
      verb: signable ? 'Sign evidence pack' : null,
      next: signable ? due.e : null,
    }
  }

  const _waitingFor = (audit, viewer) => audit.pauses.map((p) => ({ ...p, mine: p.who === PAUSE_OWNER[viewer] }))

  function _findings(audit) {
    const scripted = audit.rows.filter((r) => r.scripted).map((r) => ({
      id: r.id, name: r.name, step: ACC.status.step[r.step], counts: r.counts,
      why: (audit.attention.find((a) => a.id === r.id) || {}).why || null,
    }))
    const mock = audit.rows.filter((r) => !r.scripted)
    const mockTotals = ACC.totals(mock)
    return {
      scripted,
      mock: mock.length ? { n: mock.length, done: mockTotals.done, counts: mockTotals.counts } : null,
    }
  }

  const _connectedAppHtml = () => `
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-600">
          <span class="flex items-center gap-1.5 font-semibold text-slate-800">${ACC.logo('h-4 w-4 rounded')}${ACC.app}</span>
          <span class="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">Connected app · not part of AlayaCare</span>
          <span class="min-w-0 flex-1">The audit runs in ${ACC.app}. It reads ${ACC.cast.provider}'s AlayaCare records through a read-only connection and changes nothing in AlayaCare.</span>
          <span class="acc-note-mark" data-note="Invented: ${ACC.app} as a third-party service connected to AlayaCare, shown in AlayaCare's Apps section. The audit, its results and the evidence pack live in ${ACC.app}; this page only shows them inside AlayaCare. The connection and its read-only access are invented.">◇</span>
        </div>`

  const _headerHtml = ({ CARD, SECTION }, title, statusPill) => `
        ${_connectedAppHtml()}
        <div class="${CARD} flex items-start justify-between gap-3">
          <div class="flex items-center gap-2.5">
            ${ACC.logo('h-8 w-8 rounded-lg')}
            <div>
              <div class="${SECTION}">${title}</div>
              <div class="mt-1 pl-3 text-slate-600" x-text="ACC.cast.period + ' · ' + ACC.cast.provider"></div>
            </div>
          </div>
          ${statusPill ? '<span :class="ACC.pill(v.audit.status.tone)" x-text="v.audit.status.label"></span>' : ''}
        </div>`

  const _auditorPageHtml = (style) => `
        <div class="space-y-3" :class="careViewer === 'auditor' ? '' : 'hidden'">
          ${_headerHtml(style, `${ACC.app} · October audit`, true)}
          ${_offerHtml(style)}
          ${_progressHtml(style)}
          ${_waitingHtml(style, 'auditor', 'Waiting on', 'Nothing is waiting on anyone right now.')}
          ${_findingsHtml(style)}
          ${_signHtml(style)}
        </div>`

  const _providerPageHtml = (style) => `
        <div class="space-y-3" :class="careViewer === 'provider' ? '' : 'hidden'">
          ${_headerHtml(style, 'Questions waiting for you', false)}
          <p class="px-1 text-slate-600" x-text="'${ACC.app} is auditing ' + ACC.cast.period + ' for your clients. ' + (v.audit.state === 'none' ? 'It has not started yet.' : v.audit.state === 'running' ? 'It is still running.' : 'It has finished.')"></p>
          ${_waitingHtml(style, 'provider', `What ${ACC.app} needs from you`, 'Nothing is waiting for you right now.')}
        </div>`

  const _offerHtml = ({ CARD, NEEDS, SECTION, NEEDS_LABEL }) => `
          <template x-for="offer in (v.alayacare.audit.offer ? [v.alayacare.audit.offer] : [])" :key="'offer'">
            <div :class="offer.pick != null ? '${NEEDS}' : '${CARD}'">
              <div class="${NEEDS_LABEL}" :class="offer.pick != null ? '' : 'hidden'">Needs you</div>
              <div class="${SECTION}">${ACC.app} offers</div>
              <p class="mt-2 text-slate-700" x-text="offer.text || '${ACC.app} will offer what it could do once October has closed.'"></p>
              <div class="mt-3 space-y-1.5" :class="offer.options.length ? '' : 'hidden'">
                <template x-for="(o, j) in offer.options" :key="j">
                  <button class="block w-full rounded border px-3 py-2 text-left" :class="offer.pick === j ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-500' : 'border-dashed border-slate-400 text-slate-700'" :disabled="offer.pick !== j" @click="jumpTo(offer.next)">
                    <span class="font-medium" x-text="o.label"></span>
                    <span class="block text-xs" :class="offer.pick === j ? 'text-blue-100' : 'text-slate-500'" x-text="o.detail"></span>
                  </button>
                </template>
              </div>
            </div>
          </template>`

  const _progressHtml = ({ CARD, SECTION, BAR }) => `
          <div class="${CARD}" :class="v.audit.run?.plannedAt ? '' : 'hidden'">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <div class="${SECTION}">Progress</div>
              <div class="text-slate-600" x-text="v.audit.totals.total ? \`\${v.audit.totals.done} of \${v.audit.totals.clients} clients done · \${num(v.audit.totals.checked)} of \${num(v.audit.totals.total)} notes checked\` : 'Starting on 40 clients'"></div>
            </div>
            <div class="mt-3 h-2 rounded-full bg-slate-200"><div class="h-2 rounded-full ${BAR} transition-all" :style="\`width: \${v.audit.pct}%\`"></div></div>
            <ol class="mt-4 grid grid-cols-4 gap-3">
              <template x-for="p in v.audit.steps" :key="p.id">
                <li>
                  <div class="h-1.5 rounded-full" :class="${JSON.stringify(STEP_BAR).replace(/"/g, "'")}[p.state]"></div>
                  <div class="mt-2 leading-snug" :class="p.state === 'pending' ? 'text-slate-400' : 'text-slate-800'" x-text="p.label"></div>
                  <div class="text-xs" :class="p.state === 'waiting' ? 'text-amber-700' : 'text-slate-500'" x-text="${JSON.stringify(STEP_LABEL).replace(/"/g, "'")}[p.state]"></div>
                </li>
              </template>
            </ol>
          </div>`

  const _waitingHtml = ({ CARD, NEEDS, SECTION, NEEDS_LABEL, LINK }, viewer, title, emptyText) => `
          <div class="space-y-2" :class="v.audit.run?.startedAt ? '' : 'hidden'">
            <div class="${SECTION} px-1">${title}</div>
            <p class="${CARD} text-slate-500" :class="v.alayacare.audit.waiting.${viewer}.length ? 'hidden' : ''">${emptyText}</p>
            <template x-for="p in v.alayacare.audit.waiting.${viewer}" :key="p.client + p.who">
              <div :class="p.mine ? '${NEEDS}' : '${CARD}'">
                <div class="${NEEDS_LABEL}" x-text="p.mine ? 'Needs you' : 'Waiting on the ' + p.who.toLowerCase()"></div>
                <div class="font-medium text-slate-900" x-text="p.name"></div>
                <div class="text-slate-600" x-text="p.what + ', since ' + p.since + '.'"></div>
                <button class="mt-1.5 ${LINK}" @click="openClientTend(p.client)">Open in the ${ACC.app} tab ›</button>
              </div>
            </template>
          </div>`

  function _findingsHtml({ CARD, SECTION, LINK }) {
    const countCells = (counts) => ACC.results.map((k) => `<td class="py-2 pr-2 text-right tabular-nums" :class="${counts}.${k} ? '${ACC.status.result[k].ink} font-medium' : 'text-slate-300'" x-text="num(${counts}.${k})"></td>`).join('')
    return `
          <div class="${CARD}" :class="v.alayacare.audit.findings.scripted.length ? '' : 'hidden'">
            <div class="${SECTION}">Findings by client</div>
            <table class="mt-2 w-full text-left">
              <thead class="text-[11px] uppercase tracking-wide text-slate-500">
                <tr><th class="py-1.5 font-medium">Client</th><th class="py-1.5 font-medium">Where it is</th>${ACC.results.map((k) => `<th class="py-1.5 pr-2 text-right font-medium">${ACC.status.result[k].label}</th>`).join('')}</tr>
              </thead>
              <tbody>
                <template x-for="r in v.alayacare.audit.findings.scripted" :key="r.id">
                  <tr class="cursor-pointer border-t border-slate-100 align-top hover:bg-slate-50" @click="openClientTend(r.id)">
                    <td class="py-2 pr-2"><span class="${LINK}" x-text="r.name"></span><span class="block text-xs" :class="r.why ? 'text-amber-700' : 'text-slate-500'" x-text="r.why || r.id"></span></td>
                    <td class="py-2 pr-2"><span :class="ACC.pill(r.step.tone)" x-text="r.step.label"></span></td>
                    ${countCells('r.counts')}
                  </tr>
                </template>
                <template x-for="m in (v.alayacare.audit.findings.mock ? [v.alayacare.audit.findings.mock] : [])" :key="'mock'">
                  <tr class="border-t border-slate-200 text-slate-600">
                    <td class="py-2 pr-2"><span x-text="m.n + ' other clients'"></span> <span class="acc-note-mark" data-note="Mock clients that move by the clock alone. Every count is made up.">◇</span></td>
                    <td class="py-2 pr-2 text-xs" x-text="m.done + ' of ' + m.n + ' done'"></td>
                    ${countCells('m.counts')}
                  </tr>
                </template>
              </tbody>
            </table>
          </div>`
  }

  const _signHtml = ({ CARD, NEEDS, SECTION, NEEDS_LABEL }) => `
          <template x-for="sign in (v.alayacare.audit.sign ? [v.alayacare.audit.sign] : [])" :key="'sign'">
            <div :class="sign.signedAt ? '${CARD}' : '${NEEDS}'">
              <div class="${NEEDS_LABEL}" :class="sign.signedAt ? 'hidden' : ''">Needs you</div>
              <div class="${SECTION}">Evidence pack</div>
              <p class="mt-2 text-slate-700" x-text="sign.signedAt ? 'Built at ' + sign.finishedAt + ' and signed by you at ' + sign.signedAt + '.' : 'Built at ' + sign.finishedAt + '. Look through the findings, then sign it.'"></p>
              <template x-if="sign.verb"><button class="mt-3 rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500" @click="jumpTo(sign.next)" x-text="sign.verb"></button></template>
              <template x-if="sign.signedAt"><span class="mt-2 ${ACC.pill('go')}" x-text="'Signed ' + sign.signedAt"></span></template>
            </div>
          </template>`
})()
