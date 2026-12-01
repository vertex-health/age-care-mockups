// Tend as a tab on a client's record inside AlayaCare, the care management
// platform many providers already work in. An optional way in beside the phone
// app, not the primary design. The host page is modelled on AlayaCare's public
// product screenshots (layout and colours) and redrawn here: the wordmark is
// text, and no logo or images are copied. The Tend tab and the integration are
// invented.
//
// Like every other screen it is a view of the folded event log, so the tab
// shows the same moment as the phones. Whoever is looking sees only their own
// side: the auditor everything, the provider what Tend asked or told them, the
// client (in a family portal) only their own record.
window.ACC = window.ACC || {}

// Wrapped so its helpers don't collide with the other classic scripts' top-level names.
;(() => {
  // AlayaCare's palette, sampled from its public product screenshots.
  const ALAYA = {
    navy: '#061840',      // top bar and icon rail
    orange: '#f58220',    // the accent on the wordmark's A
    railActive: '#1158f1', // the active rail item
    accent: '#113cc9',    // active tab, sub-nav border, section bars
    tabBar: '#f7f8fa',
    page: '#f4f5f7',
  }

  const VIEWERS = {
    auditor: { label: 'Compliance auditor', branch: () => ACC.cast.provider, initials: 'CA', signedIn: () => 'Compliance auditor · read-only' },
    provider: { label: 'Service provider', branch: () => ACC.cast.provider, initials: 'SH', signedIn: () => ACC.cast.provider },
    client: { label: 'Client · family portal', branch: () => 'Family portal', initials: 'HN', signedIn: () => ACC.nameOf(ACC.cast.clientPhone) },
  }
  // The client record's tabs, as AlayaCare lays them out, with Tend added last.
  // `staff` tabs are the provider's own and are hidden in the family portal.
  const TABS = [
    { id: 'overview', label: 'Overview' }, { id: 'demographics', label: 'Demographics' }, { id: 'events', label: 'Events' },
    { id: 'care', label: 'Care Management' }, { id: 'visits', label: 'Visit Reports', staff: true }, { id: 'accounting', label: 'Accounting', staff: true },
    { id: 'scheduling', label: 'Scheduling' }, { id: 'coordination', label: 'Coordination', staff: true }, { id: 'services', label: 'Services' },
    { id: 'tasks', label: 'Tasks', staff: true }, { id: 'tend', label: ACC.app },
  ]
  const RAIL = ['Dashboard', 'Clients', 'Employees', 'Accounting', 'Schedule', 'Settings']

  const CARD = 'rounded border border-slate-200 bg-white p-4'
  const NEEDS = `${CARD} ring-1 ring-amber-400/70`
  const SECTION = `border-l-4 border-[${ALAYA.accent}] pl-2 text-[13px] font-semibold text-slate-800`
  const NEEDS_LABEL = 'mb-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700'
  const LINK = `font-medium text-[${ALAYA.accent}] underline decoration-slate-300 underline-offset-4`
  const BAR = `bg-[${ALAYA.accent}]`

  // The viewer's state, spread into the page's Alpine component.
  ACC.alayacareState = () => ({
    careOpen: false,
    careViewer: 'auditor',
    careClient: ACC.cast.clientPhone,
    careTab: 'tend',
    careArea: 'clients',
    toggleCare() {
      this.careOpen = !this.careOpen
      if (this.careOpen) setTimeout(() => document.getElementById('alayacare').scrollIntoView({ block: 'start' }), 60)
    },
    // The client is moved first so the record for (viewer, client) always exists.
    viewCareAs(viewer) {
      const visible = _visibleClients(viewer)
      if (!visible.includes(this.careClient)) this.careClient = visible[0]
      if (viewer === 'client' && TABS.find((t) => t.id === this.careTab).staff) this.careTab = 'tend'
      if (viewer === 'client') this.careArea = 'clients'
      this.careViewer = viewer
    },
    openClientTend(id) {
      this.careClient = id
      this.careTab = 'tend'
      this.careArea = 'clients'
    },
    careRecord() { return this.v.alayacare.records[this.careViewer][this.careClient] },
  })

  // Every viewer's Tend tab for every client they can open, at this moment.
  ACC.alayacareView = function (s, audit) {
    const records = {}
    for (const viewer of Object.keys(VIEWERS)) {
      const next = ACC.nextAction(s, ACC.people[viewer].pick)
      const due = next && next.state === 'due' ? next : null
      records[viewer] = {}
      for (const id of _visibleClients(viewer)) records[viewer][id] = _record(s, audit, viewer, id, due)
    }
    const lists = Object.fromEntries(Object.entries(records).map(([viewer, byId]) => [viewer, Object.entries(byId).map(([id, r]) => ({ id, needsYou: r.needsYou }))]))
    return { records, lists, audit: ACC.alayacareAuditView(s, audit) }
  }

  // The switch in the mockup bar that opens and closes the view.
  ACC.alayacareToggleHtml = () => `<button class="rounded-full px-3 py-1" :class="careOpen ? 'bg-white text-slate-900' : 'bg-slate-800 hover:bg-slate-700'" @click="toggleCare()" x-text="careOpen ? 'Close AlayaCare view' : 'Open AlayaCare view'" data-hint="Optional: Tend as a tab on a client's record inside AlayaCare, instead of the phone app. Pick whose AlayaCare it is and which client."></button>`

  ACC.alayacareHtml = () => `
<div id="alayacare" class="mx-auto mt-6 max-w-6xl scroll-mt-14 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xl" :class="careOpen ? '' : 'hidden'">
  ${_windowBarHtml()}
  <p class="acc-note mx-4 my-2.5 text-sm">An optional way in, not the primary design. ${ACC.app} is designed as a phone app first. For people who already work in AlayaCare, the same ${ACC.app} could sit as a tab on each client's record, reading the same audit. The AlayaCare page is modelled on its public product screenshots (layout and colours) and redrawn: the wordmark is text, and no logo or images are copied. The ${ACC.app} tab and the integration are invented.</p>
  <div class="flex h-[780px] flex-col border-t border-slate-200 text-[13px] leading-snug text-slate-800">
    ${_topBarHtml()}
    <div class="grid min-h-0 flex-1 grid-cols-[68px_minmax(0,1fr)]">
      ${_iconRailHtml()}
      <div class="min-h-0 bg-[${ALAYA.page}]" :class="careArea === 'audit' ? 'block' : 'hidden'">${ACC.alayacareAuditHtml({ CARD, NEEDS, SECTION, NEEDS_LABEL, LINK, BAR })}</div>
      <div class="min-h-0 flex-col bg-[${ALAYA.page}]" :class="careArea === 'clients' ? 'flex' : 'hidden'">
        ${_clientHeaderHtml()}
        ${_tabBarHtml()}
        <div class="grid min-h-0 flex-1 grid-cols-[190px_minmax(0,1fr)]">
          ${_subNavHtml()}
          <div class="min-h-0">
            <div class="h-full overflow-y-auto p-5" :class="careTab === 'tend' ? 'hidden' : ''">${_hostPlaceholderHtml()}</div>
            <div class="h-full" :class="careTab === 'tend' ? 'block' : 'hidden'">${_tendTabHtml()}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`

  // ---------- Model ----------

  function _visibleClients(viewer) {
    return viewer === 'client' ? [ACC.cast.clientPhone] : Object.keys(ACC.cast.clients)
  }

  function _record(s, audit, viewer, id, due) {
    const conversation = _conversation(s, audit, viewer, id, due)
    const composer = due && due.say && _clientOf(s, due.e) === id ? { text: due.say, attach: due.attach || null, next: due.e } : null
    const c = audit.clients[id]
    return {
      conversation,
      composer,
      needsYou: !!composer || conversation.some((m) => m.needsYou),
      plan: c.plan,
      planIsNew: c.planIsNew,
      change: c.change,
      // The provider wrote these notes, so they see them; never their results.
      notes: ACC.notesOf(id).map((n) => ({ id: n.id, date: n.date, service: n.service, quote: n.quote })),
      moreNotes: ACC.cast.clients[id].others,
    }
  }

  const _clientOf = (s, e) => e.client || (e.id && (s.questions.find((q) => q.id === e.id) || {}).client) || null

  const _role = (party) => ({ auditor: 'Compliance auditor', provider: 'Service provider', client: ACC.nameOf(ACC.cast.clientPhone).split(' ')[0] }[party])

  // What Tend said about one client, and to whom, as this viewer may see it.
  // The auditor sees every exchange; anyone else only their own.
  function _conversation(s, audit, viewer, id, due) {
    const out = []
    const sees = (party) => viewer === 'auditor' || viewer === party
    const add = (e, m) => out.push({ key: `${e.at}|${out.length}`, at: ACC.short(e.at), ...m })
    for (const e of s.log) {
      if (_clientOf(s, e) !== id) continue
      const q = e.id ? s.questions.find((x) => x.id === e.id) : null
      switch (e.kind) {
        case 'asked': if (sees(e.to)) add(e, _question(q, viewer, due)); break
        case 'answered':
          if (sees(e.source)) add(e, _said(viewer, e.source, q.answerText))
          if (e.reply && viewer === e.source) add(e, { from: 'tend', text: e.reply })
          break
        case 'told': if (sees(e.to)) add(e, { from: 'tend', to: viewer === e.to ? null : _role(e.to), text: e.text }); break
        case 'plan_uploaded': if (sees('provider')) add(e, { ..._said(viewer, 'provider', e.step.say), attach: e.step.attach }); break
        case 'corrected': if (viewer === 'auditor') add(e, _said(viewer, 'auditor', `It says ${e.to}`)); break
        case 'audited': if (viewer === 'auditor' && _isStop(e)) add(e, _stop(s, audit, e, due)); break
      }
      if (e.tells && e.tells[viewer]) add(e, { from: 'tend', update: true, text: e.tells[viewer] })
    }
    return out
  }

  function _question(q, viewer, due) {
    const mine = q.to === viewer
    const pick = mine && !q.answer && due && due.e.kind === 'answered' && due.e.id === q.id ? due.pick : null
    return {
      from: 'tend', to: mine ? null : _role(q.to), text: q.text,
      options: mine && !q.answer ? q.options.map((o) => o.label) : null,
      pick, next: pick != null ? due.e : null,
      needsYou: mine && !q.answer, unanswered: !mine && !q.answer,
    }
  }

  const _said = (viewer, party, text) => ({ from: viewer === party ? 'me' : 'other', who: viewer === party ? 'You' : _role(party), text })

  const _isStop = (e) => { const n = ACC.noteDef(e.note); return n.needsPerson && e.at === n.audits[0].at }

  // The note Tend may have misread: it shows what it saw and asks the auditor.
  function _stop(s, audit, e, due) {
    const n = ACC.noteDef(e.note)
    const fixed = !!s.corrections[n.id]
    const mine = !fixed && due && due.e.kind === 'corrected' && due.e.note === n.id
    return {
      from: 'tend', text: audit.moments.find((m) => m.key === n.id).asked, scan: n.scan,
      needsYou: !fixed, verb: mine ? due.verb : null, next: mine ? due.e : null,
    }
  }

  // ---------- Markup ----------

  // The window around the page, with the mockup's own switch for whose AlayaCare it is.
  function _windowBarHtml() {
    const viewerBtn = ([key, v]) => `<button class="rounded-full px-2.5 py-0.5" :class="careViewer === '${key}' ? 'bg-white text-slate-900' : 'text-slate-300 hover:bg-slate-700'" @click="viewCareAs('${key}')">${v.label}</button>`
    return `
  <div class="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-100 px-4 py-2">
    <span class="flex gap-1.5"><span class="h-3 w-3 rounded-full bg-slate-300"></span><span class="h-3 w-3 rounded-full bg-slate-300"></span><span class="h-3 w-3 rounded-full bg-slate-300"></span></span>
    <span class="min-w-[160px] flex-1 truncate rounded-md bg-white px-3 py-1 text-xs text-slate-500" x-text="'care-platform.example/' + (careViewer === 'client' ? 'family' : 'sunrise') + (careArea === 'audit' ? '/apps/tend/audit' : '/clients/' + careClient + '/' + careTab)"></span>
    <span class="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-900">Optional: inside AlayaCare</span>
    <span class="flex items-center gap-1 rounded-full bg-slate-900 p-1 text-xs font-medium" data-hint="Mockup control: whose AlayaCare this is. Each person sees only their own side.">
      <span class="px-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Whose</span>
      ${Object.entries(VIEWERS).map(viewerBtn).join('')}
    </span>
    <button class="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-200" @click="careOpen = false">Close ✕</button>
  </div>`
  }

  // An Alpine expression for one of VIEWERS' texts, for whoever is looking.
  const _perViewer = (text) => `{ ${Object.entries(VIEWERS).map(([key, v]) => `${key}: '${text(v)}'`).join(', ')} }[careViewer]`

  const _icon = (d, cls = 'h-4 w-4') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
  const ICONS = {
    Dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    Clients: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
    Employees: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7.5 18a4.5 4.5 0 0 1 9 0"/>',
    Accounting: '<path d="M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 2 2.6 4.5 3 4.5 1.3 4.5 3-2 3-4.5 3-4.5-1.3-4.5-3"/>',
    Schedule: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    Settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  }

  // AlayaCare's navy top bar: wordmark, search, and the signed-in person.
  const _topBarHtml = () => `
    <header class="flex shrink-0 items-center gap-4 bg-[${ALAYA.navy}] px-4 py-2 text-white">
      <span class="text-[19px] font-semibold tracking-tight"><span class="text-[${ALAYA.orange}]">A</span>layaCare</span>
      <span class="acc-note-chip !border-white/60 !text-white" data-note="Modelled on AlayaCare's public product screenshots (layout and colours), redrawn here. The wordmark is text; no logo or images are copied. The ${ACC.app} tab and the integration are invented.">◇ modelled on AlayaCare</span>
      <span class="hidden w-72 rounded bg-white px-3 py-1.5 text-xs text-slate-400 md:block">Search clients, employees, contacts</span>
      <span class="ml-auto flex items-center gap-3 text-xs">
        <span class="font-mono text-white/80" x-text="ACC.hhmm(t)"></span>
        <span class="rounded-full border border-white/30 px-2.5 py-0.5 text-white/90"><span x-text="${_perViewer((v) => v.branch())}"></span> ▾</span>
        <span class="grid h-7 w-7 place-items-center rounded-full bg-white/15 text-[11px] font-semibold" x-text="${_perViewer((v) => v.initials)}" :title="${_perViewer((v) => v.signedIn())}"></span>
        <span class="acc-note-mark !text-white" :class="careViewer === 'auditor' ? '' : 'hidden'" data-note="Invented. An independent auditor would need read-only access to the provider's AlayaCare, granted for the audit.">◇</span>
        <span class="acc-note-mark !text-white" :class="careViewer === 'client' ? '' : 'hidden'" data-note="Invented. A family portal shows the client, or a family member, only their own record: nothing about other clients, and no audit results.">◇</span>
        <span class="text-white/80">${_icon(ICONS.mail)}</span>
        <span class="text-white/80">${_icon(ICONS.logout)}</span>
      </span>
    </header>`

  const RAIL_ITEM = 'flex flex-col items-center gap-1 py-2 text-[10px]'
  const _railItemClass = (area) => `careArea === '${area}' ? 'bg-[${ALAYA.railActive}] text-white' : 'hover:text-white'`

  // AlayaCare's navy icon rail: its own items, then a separate Apps section for
  // Tend, a third-party service connected to AlayaCare. The family portal has no Apps.
  const _iconRailHtml = () => `
      <nav class="flex min-h-0 flex-col items-stretch gap-0.5 overflow-y-auto bg-[${ALAYA.navy}] py-3 text-white/75">
        <span class="mx-auto mb-3 grid h-9 w-9 place-items-center rounded-full bg-white/20 text-[11px] font-semibold text-white" x-text="${_perViewer((v) => v.initials)}"></span>
        ${RAIL.map(_hostRailItemHtml).join('')}
        ${_appsRailHtml()}
      </nav>`

  function _hostRailItemHtml(label) {
    if (label !== 'Clients') return `<span class="${RAIL_ITEM}">${_icon(ICONS[label], 'h-5 w-5')}${label}</span>`
    return `
        <button class="${RAIL_ITEM}" :class="${_railItemClass('clients')}" @click="careArea = 'clients'">${_icon(ICONS[label], 'h-5 w-5')}${label}</button>`
  }

  const _appsRailHtml = () => `
        <div :class="careViewer === 'client' ? 'hidden' : ''">
          <div class="mx-3 mb-1 mt-2 border-t border-white/15 pt-2 text-center text-[9px] font-semibold uppercase tracking-wide text-white/45">Apps</div>
          <button class="${RAIL_ITEM} w-full" :class="${_railItemClass('audit')}" @click="careArea = 'audit'" title="${ACC.app}: a connected app, not part of AlayaCare">${ACC.logo('h-5 w-5 rounded')}${ACC.app} audit</button>
        </div>`

  const _clientHeaderHtml = () => `
        <div class="flex shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-5 py-2.5">
          <span class="grid h-9 w-9 place-items-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700" x-text="ACC.nameOf(careClient).split(' ').map((w) => w[0]).join('')"></span>
          <div class="min-w-0">
            <div class="text-[15px] font-semibold text-slate-900" x-text="ACC.nameOf(careClient)"></div>
            <div class="text-xs text-slate-500" x-text="careClient + ' · Home care · ' + ACC.cast.provider + ' · Support plan generated ' + careRecord().plan.generated"></div>
          </div>
        </div>`

  // The client record's tabs, Tend last.
  function _tabBarHtml() {
    const tab = (t) => `
          <button class="-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-2 py-2.5 text-[12.5px] font-medium" :class="[careTab === '${t.id}' ? 'border-[${ALAYA.accent}] text-[${ALAYA.accent}]' : 'border-transparent text-slate-600 hover:text-slate-900', ${t.staff ? "careViewer === 'client' ? 'hidden' : ''" : "''"}]" @click="careTab = '${t.id}'">
            ${t.id === 'tend' ? ACC.logo('h-4 w-4 rounded') : ''}${t.label}
            ${t.id === 'tend' ? `<span class="h-2 w-2 rounded-full bg-amber-400" :class="careRecord().needsYou ? '' : 'hidden'"></span>` : ''}
          </button>`
    return `
        <div class="flex shrink-0 overflow-x-auto border-b border-slate-200 bg-[${ALAYA.tabBar}] px-3">${TABS.map(tab).join('')}</div>`
  }

  // The white sub-navigation beside the content: here, who this viewer can open.
  const _subNavHtml = () => `
          <nav class="min-h-0 overflow-y-auto border-r border-slate-200 bg-white py-2">
            <div class="px-4 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500" x-text="careViewer === 'client' ? 'Your record' : 'Clients'"></div>
            <template x-for="row in v.alayacare.lists[careViewer]" :key="careViewer + row.id">
              <button class="flex w-full items-center justify-between gap-2 border-l-4 px-3 py-2 text-left" :class="careClient === row.id ? 'border-[${ALAYA.accent}] bg-slate-50 font-semibold text-slate-900' : 'border-transparent text-slate-700 hover:bg-slate-50'" @click="careClient = row.id">
                <span class="min-w-0"><span class="block truncate" x-text="ACC.nameOf(row.id)"></span><span class="block text-[11px] font-normal text-slate-500" x-text="row.id"></span></span>
                <span class="h-2 w-2 shrink-0 rounded-full bg-amber-400" :class="row.needsYou ? '' : 'invisible'" title="${ACC.app} needs you"></span>
              </button>
            </template>
            <p class="px-4 pt-3 text-[11px] text-slate-400" :class="careViewer === 'client' ? 'hidden' : ''">The four clients in the scripted story. The other 36 are left out here.</p>
          </nav>`

  const _hostPlaceholderHtml = () => `
            <div class="${CARD} max-w-lg text-slate-500">
              <div class="${SECTION}" x-text="(${JSON.stringify(Object.fromEntries(TABS.map((t) => [t.id, t.label]))).replace(/"/g, "'")})[careTab]"></div>
              <p class="mt-2">AlayaCare's own page. Not mocked: only the ${ACC.app} tab is part of this mockup.</p>
              <button class="mt-3 font-medium text-[${ALAYA.accent}] underline underline-offset-4" @click="careTab = 'tend'">Open the ${ACC.app} tab ›</button>
            </div>`

  // The tab itself: what this viewer may see about the client on the left, and
  // Tend's conversation about them on the right.
  const _tendTabHtml = () => `
            <div class="grid h-full grid-cols-[minmax(0,1fr)_330px] gap-4 p-4">
              <div class="min-h-0 space-y-3 overflow-y-auto pr-1">
                ${_auditorSideHtml()}
                ${_providerSideHtml()}
                ${_clientSideHtml()}
                <p class="pt-1 text-center text-xs text-slate-400">The model reads. The rules decide. A person approves anything sent outside.</p>
              </div>
              ${_conversationHtml()}
            </div>`

  const _planCardHtml = (plan, isNew, change) => `
                  <div class="${CARD}">
                    <div class="flex flex-wrap items-center gap-2"><span class="${SECTION}" data-term="plan">Support plan</span><span class="text-xs text-slate-400" x-text="'generated ' + ${plan}.generated"></span><span :class="${isNew} ? ACC.pill('info') : 'hidden'">New today</span></div>
                    <ul class="mt-2 space-y-0.5">
                      <template x-for="svc in ${plan}.services" :key="svc.name"><li><span class="font-medium text-slate-900" x-text="svc.name"></span> <span class="text-slate-500" x-text="[svc.sub, svc.every].filter(Boolean).join(' · ')"></span> <span :class="svc.added ? ACC.pill('go') : 'hidden'">Added</span></li></template>
                    </ul>
                    <div class="mt-2 text-slate-600" :class="${change} ? '' : 'hidden'" x-text="${change} ? \`New plan read by ${ACC.app} at \${${change}.time}: \${${change}.added.join(', ')} added.\` : ''"></div>
                  </div>`

  // The auditor: the whole audit for this client, with every check and quoted words.
  const _auditorSideHtml = () => `
                <template x-for="c in (careViewer === 'auditor' ? [v.audit.clients[careClient]] : [])" :key="'a' + c.id">
                  <div class="space-y-3">
                    <div class="${CARD} flex items-start justify-between gap-3">
                      <div>
                        <div class="${SECTION}">${ACC.app} · October audit</div>
                        <div class="mt-1.5 text-slate-700" x-text="c.row ? \`\${c.row.read} of \${c.row.total} October notes read, \${c.row.checked} checked.\` : 'The October audit has not reached this client yet.'"></div>
                      </div>
                      <span :class="ACC.pill(c.step.tone)" x-text="c.step.label"></span>
                    </div>
                    <template x-for="p in v.audit.pauses.filter((x) => x.client === c.id)" :key="p.who">
                      <div class="${NEEDS}">
                        <div class="${NEEDS_LABEL}" x-text="p.who === 'Compliance auditor' ? 'Needs you' : 'Waiting on the ' + p.who.toLowerCase()"></div>
                        <div class="text-slate-700" x-text="p.what + ', since ' + p.since + (p.who === 'Compliance auditor' ? '. Answer beside.' : '.')"></div>
                      </div>
                    </template>
                    ${_planCardHtml('c.plan', 'c.planIsNew', 'c.change')}
                    <div class="${CARD}" :class="c.gaps.length || c.requests.length ? '' : 'hidden'">
                      <div class="${SECTION}">Findings beyond the notes</div>
                      <template x-for="g in c.gaps" :key="g.service"><div class="mt-2"><div class="font-medium text-slate-900">Planned care not delivered</div><div class="text-slate-600" x-text="g.service + '. ' + g.text"></div></div></template>
                      <template x-for="a in c.requests" :key="a.id"><div class="mt-2"><div class="font-medium text-slate-900" x-text="a.type + ' sent'"></div><div class="text-slate-600" x-text="\`\${a.why} Sent to \${a.to} at \${a.time}, approved by \${a.by}.\`"></div></div></template>
                    </div>
                    <div class="${CARD} space-y-3">
                      <div class="${SECTION}">October notes ${ACC.app} checked</div>
                      <template x-for="n in c.notes" :key="n.id">
                        <div class="rounded-3xl" :class="n.st ? 'border border-slate-200' : ''">
                          <template x-if="!n.st"><div class="flex items-center justify-between rounded-3xl border border-dashed border-slate-400 px-4 py-3 text-slate-500"><span x-text="n.file"></span><span>Not checked yet</span></div></template>
                          <template x-if="n.st">${ACC.noteCardHtml()}</template>
                        </div>
                      </template>
                      <p class="text-slate-600" x-text="\`\${c.others} of \${c.othersTotal} other October notes checked so far: all approved.\`"></p>
                    </div>
                  </div>
                </template>`

  // The provider: their own plan and notes, and what Tend asked or told them. No results.
  const _providerSideHtml = () => `
                <template x-for="r in (careViewer === 'provider' ? [careRecord()] : [])" :key="'p' + careClient">
                  <div class="space-y-3">
                    <div class="${CARD} flex items-center gap-2"><span class="${SECTION}">${ACC.app} · about your notes</span><span class="acc-note-mark" data-note="Invented. The provider sees only what concerns their own notes: what Tend asked or told them about this client. No audit results they weren't told about.">◇</span></div>
                    <template x-for="m in r.conversation.filter((x) => x.needsYou)" :key="m.key">
                      <div class="${NEEDS}"><div class="${NEEDS_LABEL}">Needs you</div><div class="text-slate-700" x-text="m.text"></div><div class="mt-1 font-medium text-amber-700">Answer it beside, or on your phone.</div></div>
                    </template>
                    <div class="${NEEDS}" :class="r.composer ? '' : 'hidden'"><div class="${NEEDS_LABEL}">Ready to send</div><div class="text-slate-700">Send ${ACC.app} the client's new support plan beside.</div></div>
                    ${_planCardHtml('r.plan', 'r.planIsNew', 'r.change')}
                    <div class="${CARD}">
                      <div class="${SECTION}">Your October notes</div>
                      <ul class="mt-1 divide-y divide-slate-200">
                        <template x-for="n in r.notes" :key="n.id">
                          <li class="py-2"><div><span class="font-medium text-slate-900" x-text="n.date"></span> <span class="text-slate-500" x-text="'· ' + n.service"></span></div><div class="italic text-slate-600" x-text="'“' + n.quote + '”'"></div></li>
                        </template>
                      </ul>
                      <p class="mt-1 text-slate-500" x-text="\`And \${r.moreNotes} more notes this month.\`"></p>
                    </div>
                  </div>
                </template>`

  // The client, in a family portal: their plan and care in plain words.
  const _clientSideHtml = () => `
                <div class="space-y-3" :class="careViewer === 'client' ? '' : 'hidden'">
                  <div class="${CARD}"><div class="${SECTION}">${ACC.app} · your care</div><div class="mt-1.5 text-[15px] font-semibold text-slate-900" x-text="'Hello ' + v.client.first"></div></div>
                  <template x-for="q in v.client.questions.filter((x) => !x.answer)" :key="q.key">
                    <div class="${NEEDS}"><div class="${NEEDS_LABEL}">Needs you</div><div class="text-slate-700" x-text="q.text"></div><div class="mt-1 font-medium text-amber-700">Answer it beside, or on your phone.</div></div>
                  </template>
                  <div class="${CARD}">
                    <div class="${SECTION}">What your plan covers</div>
                    <ul class="mt-2 space-y-0.5"><template x-for="svc in v.client.plan.services" :key="svc.name"><li><span class="font-medium text-slate-900" x-text="svc.name"></span><span class="text-slate-500" x-text="svc.sub ? ' · ' + svc.sub : ''"></span></li></template></ul>
                  </div>
                  <div class="${CARD}">
                    <div class="${SECTION}">Your care in October</div>
                    <p class="mt-2 text-slate-500" :class="v.client.visits.length ? 'hidden' : ''">Your October care is still being checked.</p>
                    <ul class="mt-1 divide-y divide-slate-200">
                      <template x-for="visit in v.client.visits" :key="visit.key">
                        <li class="flex flex-wrap items-start justify-between gap-2 py-2"><span><span class="block font-medium text-slate-900" x-text="visit.date"></span><span class="block text-slate-600" x-text="visit.what"></span></span><span :class="ACC.pill(visit.inPlan ? 'go' : 'neutral')" x-text="visit.inPlan ? 'In your plan' : 'Not in your plan yet'"></span></li>
                      </template>
                    </ul>
                    <p class="text-slate-600" :class="v.client.visits.length ? '' : 'hidden'" x-text="\`And \${v.client.others} other visits, all in your plan.\`"></p>
                  </div>
                  <template x-for="a in v.client.requests" :key="a.id">
                    <div class="${CARD}">
                      <div class="${SECTION}">Sent for you</div>
                      <p class="mt-2 text-slate-600" x-text="\`\${a.type} to \${a.to}, sent at \${a.time} because you asked.\`"></p>
                      <div class="mt-2 space-y-1.5 border-l-2 border-slate-300 pl-3 text-slate-700"><template x-for="(line, i) in a.lines" :key="i"><p x-text="line"></p></template></div>
                    </div>
                  </template>
                </div>`

  // Tend's conversation about this one client, in the tab beside what it is about.
  // A blue choice is this viewer's next step in the scripted day, as on the phone.
  const _conversationHtml = () => `
              <div class="flex min-h-0 flex-col rounded border border-slate-200 bg-white text-[14px] leading-relaxed">
                <div class="flex shrink-0 items-center gap-2.5 border-b border-slate-200 px-4 py-3">
                  ${ACC.logo('h-8 w-8 rounded-full')}
                  <div class="min-w-0">
                    <div class="font-semibold text-slate-900" x-text="'${ACC.app}, about ' + ACC.nameOf(careClient).split(' ')[0]"></div>
                    <div class="text-xs leading-snug text-slate-500">Only what concerns this client. The whole conversation is in the ${ACC.app} app.</div>
                  </div>
                </div>
                <div class="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3" x-effect="stick($el, careOpen + '|' + careViewer + '|' + careClient + '|' + careTab + '|' + careRecord().conversation.length)">
                  <div class="pt-10 text-center text-[13px] text-slate-400" :class="careRecord().conversation.length ? 'hidden' : ''">Nothing from ${ACC.app} about this client yet.</div>
                  <template x-for="m in careRecord().conversation" :key="careViewer + careClient + m.key">
                    <div>
                      <template x-if="m.update"><div class="border-l-2 border-slate-200 pl-3 text-[13px] leading-snug text-slate-500"><span class="font-medium text-slate-400" x-text="m.at"></span> <span x-text="m.text"></span></div></template>
                      <template x-if="!m.update && m.from === 'me'">
                        <div class="flex justify-end"><div class="max-w-[85%] rounded-3xl rounded-br-lg bg-blue-600 px-4 py-2.5 text-white">
                          <template x-if="m.attach"><div class="mb-1.5 flex items-center gap-2 rounded-xl bg-white/15 px-2.5 py-1.5 text-xs"><span class="rounded bg-white/25 px-1 py-0.5 text-[9px] font-semibold">PDF</span><span x-text="m.attach"></span></div></template>
                          <span x-text="m.text"></span>
                        </div></div>
                      </template>
                      <template x-if="!m.update && m.from === 'other'">
                        <div class="flex justify-end"><div class="max-w-[85%] rounded-3xl rounded-br-lg border border-slate-300 px-4 py-2.5 text-slate-800">
                          <div class="text-[11px] font-semibold uppercase tracking-wide text-slate-500" x-text="m.who + ' · ' + m.at"></div>
                          <template x-if="m.attach"><div class="my-1 text-xs text-slate-500" x-text="'Attached: ' + m.attach"></div></template>
                          <span x-text="m.text"></span>
                        </div></div>
                      </template>
                      <template x-if="!m.update && m.from === 'tend'">
                        <div class="max-w-[95%] rounded-3xl rounded-bl-lg bg-slate-100 px-4 py-3 text-slate-900" :class="m.needsYou ? 'ring-1 ring-amber-400/70' : ''">
                          <div class="mb-1 text-[11px] font-semibold uppercase tracking-wide" :class="m.needsYou ? 'text-amber-700' : 'text-slate-500'" x-text="(m.needsYou ? 'Needs you' : m.to ? '${ACC.app} to ' + m.to : '${ACC.app}') + ' · ' + m.at"></div>
                          <span x-text="m.text"></span>
                          <template x-if="m.scan"><span class="mt-2 block rounded-xl bg-slate-200 px-3.5 py-2 font-serif text-xl italic text-slate-800">Date: <span x-text="m.scan"></span></span></template>
                          <template x-if="m.unanswered"><div class="mt-1 text-[13px] font-medium text-amber-700">No answer yet.</div></template>
                          <template x-if="m.options"><div class="mt-2.5 space-y-1.5">
                            <template x-for="(o, j) in m.options" :key="j">
                              <button class="block w-full rounded-xl border px-3 py-2 text-left" :class="m.pick === j ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-500' : 'border-dashed border-slate-400 text-slate-700'" :disabled="m.pick !== j" @click="jumpTo(m.next)" x-text="o"></button>
                            </template>
                          </div></template>
                          <template x-if="m.verb"><button class="mt-2.5 block w-full rounded-xl bg-blue-600 px-3 py-2 text-center font-medium text-white hover:bg-blue-500" @click="jumpTo(m.next)" x-text="m.verb"></button></template>
                        </div>
                      </template>
                    </div>
                  </template>
                </div>
                <template x-for="composer in (careRecord().composer ? [careRecord().composer] : [])" :key="careViewer + careClient">
                  <div class="shrink-0 px-4 pb-4 pt-2">
                    <div class="flex items-end gap-2 rounded-[22px] bg-slate-100 py-1.5 pl-3 pr-1.5 ring-1 ring-blue-500">
                      <div class="min-w-0 flex-1 py-1">
                        <template x-if="composer.attach"><div class="mb-1 flex items-center gap-2 rounded-xl bg-slate-200 px-2.5 py-1.5 text-xs text-slate-800"><span class="rounded bg-slate-400 px-1 py-0.5 text-[9px] font-semibold">PDF</span><span x-text="composer.attach"></span></div></template>
                        <span x-text="composer.text"></span>
                      </div>
                      <button class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-600 font-semibold text-white hover:bg-blue-500" @click="jumpTo(composer.next)" aria-label="Send">↑</button>
                    </div>
                  </div>
                </template>
              </div>`
})()
