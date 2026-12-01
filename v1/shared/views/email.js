// Tend by email: an optional channel for people who won't install anything.
// Email works here the way email does. Tend sends formal notices from a
// no-reply address; anything that needs an answer links to a Tend response
// page in the browser, where the person answers and submits. Each person's
// inbox is a view of the same event log as the phones, so the same questions
// arrive, and the same answers land, at the same moments of the hour.
window.ACC = window.ACC || {}

// Wrapped so its names stay out of the one global scope every classic script
// on the page shares with the other views.
;(() => {
  const TEND = { name: 'Tend', address: 'notifications@tend.example' }
  const INTAKE = 'documents@tend.example'
  const SIGN_OFF = ['Kind regards,', 'The Tend team']

  const MAILBOXES = {
    auditor: {
      name: () => 'Alex Morgan', address: () => 'alex.morgan@audit.example', letter: () => 'A', greeting: () => 'Dear Alex',
      sentBecause: () => `you are the auditor for ${ACC.cast.provider}'s ${ACC.cast.period} audit`,
    },
    provider: {
      name: () => ACC.cast.provider, address: () => 'office@sunrise.example', letter: () => 'S', greeting: () => `Dear ${ACC.cast.provider} team`,
      sentBecause: () => `${ACC.cast.provider} is the provider named in the ${ACC.cast.period} audit`,
    },
    client: {
      name: () => ACC.nameOf(ACC.cast.clientPhone), address: () => 'harold.nguyen@home.example', letter: () => _first(ACC.cast.clientPhone)[0],
      greeting: () => `Dear ${_first(ACC.cast.clientPhone)}`,
      sentBecause: () => `${ACC.cast.provider} provides your home care`,
    },
  }

  // ---------- Model ----------

  // Every person's mail at this moment: their inbox newest first, what they
  // have sent, a draft the scripted day has them send next, and the response
  // pages their emails link to.
  ACC.emailView = function (s, totals) {
    const out = {}
    for (const who of Object.keys(MAILBOXES)) {
      const next = ACC.nextAction(s, ACC.people[who].pick)
      const forms = MAIL[who].forms(s, next, totals)
      const inbox = []
      for (const e of s.log) MAIL[who].notices(e, s, inbox, totals)
      const outbox = MAIL[who].outbox ? MAIL[who].outbox(s, next) : { sent: [], draft: null }
      out[who] = _finishMailbox(who, inbox, forms, outbox, s, next)
    }
    return out
  }

  ACC.emailMailbox = (who) => ({
    name: MAILBOXES[who].name(), address: MAILBOXES[who].address(), letter: MAILBOXES[who].letter(),
    footer: `This email was sent to ${MAILBOXES[who].address()} because ${MAILBOXES[who].sentBecause()}. Please do not reply to this email: replies to this address are not read.`,
  })

  // The mail client's own state, spread into the page's Alpine component. Each
  // person has their own browser: the mail tab, and a Tend tab once they
  // follow a Respond link.
  ACC.emailState = () => ({
    emailOpen: false,
    emailWho: 'auditor',
    emailTab: { auditor: 'mail', provider: 'mail', client: 'mail' },
    emailFolder: { auditor: 'inbox', provider: 'inbox', client: 'inbox' },
    emailOpened: { auditor: null, provider: null, client: null },
    emailRead: { auditor: [], provider: [], client: [] },
    emailForm: { auditor: null, provider: null, client: null },
    emailFolderList(who) { const box = this.v.email[who]; return this.emailFolder[who] === 'sent' ? box.sent : box.inbox },
    openedEmail(who) { return this.emailFolderList(who).find((m) => m.id === this.emailOpened[who]) || null },
    isUnread(who, m) { return m.from === 'tend' && !this.emailRead[who].includes(m.id) },
    unreadCount(who) { return this.v.email[who].inbox.filter((m) => this.isUnread(who, m)).length },
    openEmail(who, id) {
      this.emailOpened = { ...this.emailOpened, [who]: id }
      if (!this.emailRead[who].includes(id)) this.emailRead = { ...this.emailRead, [who]: [...this.emailRead[who], id] }
    },
    closeEmail(who) { this.emailOpened = { ...this.emailOpened, [who]: null } },
    showFolder(who, folder) { this.emailFolder = { ...this.emailFolder, [who]: folder }; this.closeEmail(who); this.showMailTab(who) },
    showMailTab(who) { this.emailTab = { ...this.emailTab, [who]: 'mail' } },
    openForm(who, id) {
      this.emailForm = { ...this.emailForm, [who]: id }
      this.emailTab = { ...this.emailTab, [who]: 'respond' }
    },
    openedForm(who) { return this.v.email[who].forms[this.emailForm[who]] || null },
    // A link to the record signs the person in to the browser view, at what it is about.
    followSecureLink(who, closer) {
      this.web = true
      this.account = who
      this.$nextTick(() => {
        if (who === 'auditor' && closer) this.webLook(closer)
        document.getElementById('browser').scrollIntoView({ block: 'start' })
      })
    },
  })

  // ---------- Private: the auditor ----------

  function _auditorNotices(e, s, inbox, totals) {
    const { provider, period } = ACC.cast
    switch (e.kind) {
      case 'suggested':
        inbox.push(_notice(e.at, 'scope', `Action required: ${period} audit ready to begin`, {
          paras: [`All progress notes for ${period} have now been received for ${provider}'s 40 clients, and the monthly compliance audit is ready to begin.`,
            'Please choose how you would like Tend to carry out this month\'s audit.'],
          button: { label: 'Choose audit scope', form: 'scope' } }))
        break
      case 'planned':
        inbox.push(_notice(e.at, 'started', `Confirmation: ${period} audit has started`, {
          paras: [`This email confirms that the ${period} audit for ${provider} began at ${ACC.short(e.at)} on ${ACC.cast.dateLabel}.`, 'Tend will complete the following steps:'],
          list: ACC.cast.plan.map((p) => p.label),
          after: ['We will contact you only when a decision is needed from you. You can check progress at any time.'],
          button: { label: 'View audit progress', closer: { name: 'audit' } } }))
        break
      case 'audited': {
        const n = ACC.noteDef(e.note)
        if (!n.needsPerson || e.at !== n.audits[0].at) break
        inbox.push(_notice(e.at, `date-${n.id}`, `Action required: please confirm a service date for ${_initialled(e.client)} (${e.client})`, {
          paras: [`While auditing ${period}, Tend could not confirm the service date on a handwritten progress note for ${_initialled(e.client)} (${e.client}). The date appears to read ${n.dateWritten}, which is before the client's current support plan began.`,
            'So that no date is recorded incorrectly, please review the original note and confirm the date it shows.'],
          details: _dateDetails(e.client, n),
          button: { label: 'Review note and confirm date', form: `date-${n.id}` } }))
        break
      }
      case 'finished':
        inbox.push(_notice(e.at, 'pack', `Action required: ${period} evidence pack ready for signature`, {
          paras: [`The ${period} audit for ${provider} was completed at ${ACC.short(e.at)}. The evidence pack is ready for your review and signature.`],
          details: _packDetails(totals),
          button: { label: 'Review and sign', form: 'pack' } }))
        break
      case 'signed':
        inbox.push(_notice(e.at, 'signed', `Confirmation: ${period} evidence pack signed`, {
          paras: [`You signed the ${period} evidence pack for ${provider} at ${ACC.short(e.at)} on ${ACC.cast.dateLabel}. It has been filed with the audit record.`],
          button: { label: 'View evidence pack', closer: { name: 'audit' } } }))
        break
    }
  }

  function _auditorForms(s, next, totals) {
    const { provider, period } = ACC.cast
    const forms = {}
    if (s.suggestion) {
      const delegated = _logged(s, (e) => e.kind === 'delegated')
      const chosen = delegated ? delegated.step.pick : null
      forms.scope = _form('auditor', 'scope', `Choose the scope of the ${period} audit`, {
        intro: 'Select one option. Tend will begin as soon as you submit.',
        details: [['Provider', provider], ['Period', period], ['Clients', '40']],
        questions: [_question('scope', {
          text: 'How would you like Tend to proceed?', options: s.suggestion.options, submit: 'Start audit',
          chosen, answeredAt: delegated && delegated.at,
          pick: _nextPick(next, (e) => e.kind === 'delegated', chosen), next })] })
    }
    for (const e of s.log) {
      if (e.kind !== 'audited') continue
      const n = ACC.noteDef(e.note)
      if (!n.needsPerson || e.at !== n.audits[0].at) continue
      const fix = s.corrections[n.id]
      const chosen = fix ? 0 : null
      forms[`date-${n.id}`] = _form('auditor', `date-${n.id}`, 'Confirm a service date', {
        intro: 'Compare the date on the scanned note with the date Tend read, then select what the note shows.',
        details: _dateDetails(e.client, n),
        scan: `Date: ${n.scan}`,
        questions: [_question(n.id, {
          text: 'What date does the note show?',
          options: [{ label: n.scan }, { label: n.dateWritten }, { label: 'I can\'t tell from the scan' }], submit: 'Confirm date',
          chosen, answeredAt: fix && fix.at,
          pick: _nextPick(next, (x) => x.kind === 'corrected' && x.note === n.id, chosen), next })] })
    }
    if (s.run && s.run.finishedAt) {
      const signable = !s.run.signedAt && next && next.state === 'due' && next.e.kind === 'signed'
      forms.pack = _form('auditor', 'pack', `Review and sign the ${period} evidence pack`, {
        intro: `The pack holds every note checked for ${provider} in ${period}, with each result, its reasons, and every answer given by a person.`,
        details: _packDetails(totals),
        questions: [_question('sign', {
          heading: 'Declaration', options: [{ label: 'I have reviewed the evidence pack and approve it for filing.' }], confirm: true, submit: 'Sign evidence pack',
          chosen: s.run.signedAt ? 0 : null, answeredAt: s.run.signedAt, pick: signable ? 0 : null, next })] })
    }
    return forms
  }

  // ---------- Private: the provider ----------

  function _providerNotices(e, s, inbox) {
    const { period } = ACC.cast
    switch (e.kind) {
      case 'batched': {
        const questions = _providerQuestions(s)
        inbox.push(_notice(e.at, 'questions', `Action required: ${questions.length} questions about your ${period} progress notes`, {
          paras: [`As part of the ${period} compliance audit, we need your help with ${questions.length} items relating to your clients' progress notes:`],
          list: questions.map((q) => FORMAL[q.id].summary()),
          after: ['Please respond by Friday 6 November 2026.'],
          button: { label: 'Respond to questions', form: 'questions' } }))
        break
      }
      case 'told':
        if (e.to !== 'provider') break
        inbox.push(_notice(e.at, `notice-${e.client}`, `Notice: 2 visits for ${_initialled(e.client)} cannot be approved at this time`, {
          paras: [`Two progress notes for ${_initialled(e.client)} (${e.client}) record garden maintenance on 8 and 22 October 2026. Garden maintenance is not included in the client's current support plan, so these visits cannot be approved at this time.`,
            'The client has confirmed that both visits took place and has asked My Aged Care to review their support plan. We will let you know if anything changes.',
            'No action is required from you.'] }))
        break
      case 'plan_read':
        inbox.push(_notice(e.at, `plan-${e.client}`, `Confirmation: updated support plan received for ${_initialled(e.client)}`, {
          paras: [`Thank you. We have received the updated support plan for ${_initialled(e.client)} (${e.client}), generated ${ACC.cast.clients[e.client].plans.new.generated}.`,
            `The following service has been added: ${e.added.join(', ')}. ${_initialled(e.client)}'s ${period} progress notes will now be checked again against the updated plan. No other clients are affected.`] }))
        break
    }
  }

  function _providerForms(s, next) {
    const questions = _providerQuestions(s)
    if (!questions.length) return {}
    return {
      questions: _form('provider', 'questions', `Questions about your ${ACC.cast.period} progress notes`, {
        intro: 'Answer each question separately. You can come back to this page at any time using the link in your email.',
        details: [['Provider', ACC.cast.provider], ['Period', ACC.cast.period]],
        questions: questions.map((q) => _clientQuestion(q, next, { heading: `Question ${q.batch.n} of ${q.batch.of}`, submit: 'Submit answer' })) }),
    }
  }

  // The plan the provider sends to Tend's document address, as an email of
  // their own: a draft once the scripted day has them send it, then sent mail.
  function _providerOutbox(s, next) {
    const uploaded = _logged(s, (e) => e.kind === 'plan_uploaded')
    const e = uploaded || (next && next.state === 'due' && next.e.kind === 'plan_uploaded' ? next.e : null)
    if (!e) return { sent: [], draft: null }
    const mail = {
      id: `sent-plan-${e.client}`, at: e.at, from: 'me', to: INTAKE, attach: e.step.attach,
      subject: `Updated support plan – ${ACC.nameOf(e.client)} (${e.client})`,
      paras: ['Hello,', `Please find attached the updated support plan for ${ACC.nameOf(e.client)} (${e.client}), generated ${ACC.cast.clients[e.client].plans.new.generated}.`, 'Kind regards,', ACC.cast.provider],
    }
    return uploaded ? { sent: [mail], draft: null } : { sent: [], draft: { ...mail, next: next.e } }
  }

  const _providerQuestions = (s) => s.questions.filter((q) => q.batch && q.to === 'provider')

  // ---------- Private: the client ----------

  function _clientNotices(e, s, inbox) {
    const { provider } = ACC.cast
    switch (e.kind) {
      case 'asked':
        if (e.to !== 'client' || inbox.some((m) => m.id === 'care')) break
        inbox.push(_notice(e.at, 'care', 'Please confirm your recent home care services', {
          paras: [`We are contacting you on behalf of the independent auditor who reviews the care provided by ${provider}.`,
            'Our records show that garden maintenance was carried out at your home on the dates below. Please let us know whether these visits took place.'],
          details: [['Service', 'Garden maintenance'], ['Dates', '8 October 2026 and 22 October 2026'], ['Provider', provider]],
          button: { label: 'Confirm my services', form: 'care' },
          after: ['This should take less than a minute. If you would rather speak to someone, you can say so on the response page.'] }))
        break
      case 'sent':
        if (e.client !== ACC.cast.clientPhone) break
        inbox.push(_notice(e.at, 'review-sent', 'Confirmation: your support plan review request has been sent', {
          paras: ['As you asked, we have sent a request to My Aged Care to review your support plan. A copy of the request is below.'],
          quote: { to: e.to, subject: e.subject, lines: e.lines },
          after: ['My Aged Care will contact you directly about next steps. You do not need to do anything else.'] }))
        break
    }
  }

  function _clientForms(s, next) {
    const questions = s.questions.filter((q) => q.to === 'client')
    if (!questions.length) return {}
    return {
      care: _form('client', 'care', 'Confirm your recent home care services', {
        intro: 'Please answer the question below. Your answers are shared only with the auditor.',
        details: [['Service', 'Garden maintenance'], ['Dates', '8 and 22 October 2026'], ['Provider', ACC.cast.provider]],
        questions: questions.map((q, i) => _clientQuestion(q, next, { heading: i ? 'One more question' : null, submit: 'Submit' })) }),
    }
  }

  // Each question in the formal words of a notice, not the agent's chat.
  const FORMAL = {
    'Q-1': {
      summary: () => `${_initialled('C-01')} (C-01): the service on a handwritten note dated 14 October could not be read.`,
      text: () => `Progress note dated 14 October 2026 for ${_initialled('C-01')} (C-01): the service written on this handwritten note could not be read. Which service was delivered at this visit?`,
    },
    'Q-4': {
      summary: () => `${_initialled('C-03')} (C-03): no occupational therapy notes were received for October, although the support plan includes fortnightly visits.`,
      text: () => `${_initialled('C-03')}'s (C-03) support plan includes occupational therapy every fortnight. No progress notes for this service were received for October 2026; the most recent is dated 29 September 2026. Were any occupational therapy visits delivered in October?`,
    },
    'Q-2': { text: () => 'Did garden maintenance take place at your home on 8 and 22 October 2026?' },
    'Q-3': { text: () => 'Garden maintenance is not part of your current support plan, so these visits cannot be approved as they stand. Would you like us to ask My Aged Care to review your support plan on your behalf?' },
  }

  const MAIL = {
    auditor: { notices: _auditorNotices, forms: _auditorForms },
    provider: { notices: _providerNotices, forms: _providerForms, outbox: _providerOutbox },
    client: { notices: _clientNotices, forms: _clientForms },
  }

  // ---------- Private: model helpers ----------

  const _notice = (at, id, subject, body) => ({ at, id, subject, from: 'tend', ...body })

  function _finishMailbox(who, inbox, forms, outbox, s, next) {
    const greeting = MAILBOXES[who].greeting()
    const stamp = (m) => {
      const mins = Math.max(0, Math.round((s.t - ACC.sec(m.at)) / 60))
      m.time = ACC.short(m.at)
      m.date = `Tue 3 Nov, ${ACC.short(m.at)} (${mins === 0 ? 'just now' : mins === 1 ? '1 minute ago' : `${mins} minutes ago`})`
      m.fresh = s.t - ACC.sec(m.at) < 90
    }
    for (const m of inbox) {
      const form = m.button && m.button.form ? forms[m.button.form] : null
      m.greeting = greeting
      m.signOff = SIGN_OFF
      m.needsYou = !!form && form.open
      m.snippet = `${greeting}, ${m.paras[0]}`
      stamp(m)
    }
    for (const m of outbox.sent) { m.snippet = m.paras.slice(1).join(' '); stamp(m) }
    return {
      inbox: [...inbox].sort((a, b) => ACC.sec(b.at) - ACC.sec(a.at)),
      sent: outbox.sent,
      draft: outbox.draft,
      forms,
      needs: inbox.filter((m) => m.needsYou).length,
      next,
    }
  }

  function _form(who, id, title, body) {
    const open = body.questions.some((q) => q.chosen == null)
    return { id, title, ref: `TND-2611-${_token(who + id).slice(0, 4).toUpperCase()}`, url: `respond.tend.example/r/${_token(who + id)}`, open, ...body }
  }

  function _question(key, { heading = null, text = null, options, submit, chosen, answeredAt, pick, next, confirm = false }) {
    return {
      key, heading, text, options, submit, confirm, chosen, pick, next: pick != null ? next.e : null,
      answer: chosen != null ? options[chosen].label : null,
      answeredAt: answeredAt ? ACC.short(answeredAt) : null,
    }
  }

  const _clientQuestion = (q, next, more) => _question(q.id, {
    text: FORMAL[q.id] ? FORMAL[q.id].text() : q.text, options: q.options,
    chosen: q.chosen, answeredAt: q.answer && q.answer.at,
    pick: _nextPick(next, (e) => e.kind === 'answered' && e.id === q.id, q.chosen), next, ...more,
  })

  // The blue goes on the answer the scripted day gives next, once it is due.
  function _nextPick(next, isThisAnswer, chosen) {
    return chosen == null && next && next.state === 'due' && isThisAnswer(next.e) ? next.pick : null
  }

  const _logged = (s, test) => s.log.find(test) || null

  const _dateDetails = (client, n) => [['Client', `${_initialled(client)} (${client})`], ['Note', n.id], ['Provider', ACC.cast.provider], ['Date as read', n.dateWritten]]

  function _packDetails(totals) {
    const n = (x) => x.toLocaleString('en-AU')
    const c = totals.counts
    return [['Notes checked', n(totals.checked)], ['Clients', String(totals.clients)], ['Approved', n(c.approved)],
      ['Not approved', n(c.not_approved)], ['Outside the plan', n(c.outside_plan_scope)], ['Needs review', n(c.needs_review)]]
  }

  // A stable, link-like token for a response page.
  function _token(seed) {
    let h = 2166136261
    for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
    return (h >>> 0).toString(36).padStart(7, '0')
  }

  const _first = (id) => ACC.nameOf(id).split(' ')[0]
  const _initialled = (id) => { const [first, last] = ACC.nameOf(id).split(' '); return `${first} ${last[0]}.` }
})()
