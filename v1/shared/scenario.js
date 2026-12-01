// The one scripted day every mockup screen reads: Tuesday 3 November 2026,
// when the compliance auditor has the agent audit October.
//
// The audit is told as one hour, 09:00 to 10:00, with something happening every
// few minutes, so it can be played at a steady clock and still be followed.
// People answer within minutes here; in life they would take longer.
//
// Three people, one agent:
//   auditor   independent of the provider; checks recorded care against
//             approved care and signs the result
//   provider  delivered the care and wrote the notes (one person at Sunrise Home Care)
//   client    the person the support plan belongs to (Harold, C-02)
//
// Everything here is invented for the mockups. The check names, outcomes and
// reason wording follow the real rules (packages/plan-audit), and a note's
// result is decided from its checks by ACC.decide (shared/fold.js), never
// written here.
//
// Each event is a fact with its source. An event a person performs says so in
// `step: { who, screen, do, verb, pick, say, attach, avail, quiet }`:
//   `who`     auditor, provider or client
//   `pick`    which of the agent's offered options they tap
//   `say`     what they send the agent (with an optional `attach`)
//   `avail`   when its trigger has happened, so it can't be offered early
//   `quiet`   hides it until then
// `tells: { who: text }` is a short update the agent gives someone about it.
//
// Made up, and not in the product today:
//   - The phone app, and an agent that people talk to.
//   - An independent auditor's agent asking providers and clients questions.
//   - A client confirming that care happened, kept as evidence.
//   - The client approving a plan review request, and who receives it.
//   - Noticing that a plan service has no notes, and how often a service is planned.
//   - Standing instructions that let the agent act without asking.
//   - Holding questions for a provider and sending them in one message.
//   - A person correcting a fact the model misread.
window.ACC = window.ACC || {}

const SUNRISE = 'Sunrise Home Care'
const N = (id) => ACC.nameOf(id)
const F = (id) => ACC.nameOf(id).split(' ')[0]

ACC.cast = {
  dateLabel: 'Tuesday 3 November 2026',
  period: 'October 2026',
  // The stretch of the day the mockup plays: from just before the agent's first
  // message to just after the pack is signed.
  day: { start: '09:00:00', end: '10:00:00' },
  provider: SUNRISE,
  clientPhone: 'C-02',
  task: 'Audit October for all 40 clients, chase anything missing, and build the evidence pack.',
  // The agent's plan for the run, and when each step is in progress.
  plan: [
    { id: 'read', label: 'Read every October note', from: '09:06:00', to: '09:35:00' },
    { id: 'check', label: 'Check each note against the client\'s support plan', from: '09:07:00', to: '09:51:00' },
    { id: 'chase', label: 'Chase anything missing or unclear', from: '09:10:00', to: '09:44:00' },
    { id: 'pack', label: 'Build the evidence pack', from: '09:51:00', to: '09:55:00' },
  ],
  instructions: {
    ask_provider: { name: 'If a note can\'t be read, ask the provider who wrote it', allows: 'Send one question to that provider, about that note only.' },
  },
  // The four clients the story follows, all with one provider. `others` is how
  // many more October notes each has, all approved. `start` → `readEnd` →
  // `checkEnd` is their slot in the run.
  clients: {
    'C-01': {
      start: '09:06:00', readEnd: '09:08:30', checkEnd: '09:09:50', others: 22,
      plans: { old: { generated: '12 May 2026', services: [
        { name: 'Domestic Assistance', sub: 'General house cleaning', provider: SUNRISE },
        { name: 'Meals', sub: 'At Home', provider: SUNRISE },
      ] } },
    },
    'C-02': {
      start: '09:08:00', readEnd: '09:11:30', checkEnd: '09:13:00', others: 25,
      plans: { old: { generated: '20 January 2026', services: [
        { name: 'Domestic Assistance', sub: 'General house cleaning', provider: SUNRISE },
        { name: 'Social Support Individual', sub: 'Telephone/Web Contact', provider: SUNRISE },
      ] } },
    },
    'C-03': {
      start: '09:24:00', readEnd: '09:29:00', checkEnd: '09:32:00', others: 30,
      plans: { old: { generated: '2 June 2026', services: [
        { name: 'Allied Health and Therapy Services', sub: 'Occupational Therapy', provider: SUNRISE, every: 'fortnightly' },
        { name: 'Domestic Assistance', sub: 'General house cleaning', provider: SUNRISE },
        { name: 'Meals', sub: 'At Home', provider: SUNRISE },
      ] } },
    },
    'C-04': {
      start: '09:16:00', readEnd: '09:21:00', checkEnd: '09:26:00', others: 21,
      plans: {
        old: { generated: '3 March 2026', services: [
          { name: 'Social Support Individual', sub: 'Accompanied Activities e.g Shopping', provider: SUNRISE },
          { name: 'Domestic Assistance', sub: 'General house cleaning', provider: SUNRISE },
        ] },
        new: { generated: '1 October 2026', services: [
          { name: 'Social Support Individual', sub: 'Accompanied Activities e.g Shopping', provider: SUNRISE },
          { name: 'Domestic Assistance', sub: 'General house cleaning', provider: SUNRISE },
          { name: 'Transport', sub: null, provider: SUNRISE, added: true },
        ] },
      },
    },
  },
}

// ---------- The notes the story shows ----------
// `audits` is each time the rules ran on the note: `over` replaces the default
// (passing) reason for a check, as [outcome, why].
const OUTSIDE = (name) => ({
  service_approval: ['outside_plan_scope', `${name} is not a service a support plan covers.`],
  provider: ['not_applicable', 'Not checked, because the service is not in the plan.'],
})
const NOT_IN_PLAN = (name) => ({
  service_approval: ['not_approved', `${name} is not in the support plan.`],
  provider: ['not_applicable', 'Not checked, because the service is not in the plan.'],
})

ACC.noteDefs = [
  // C-01: a handwritten note whose service can't be read
  { id: 'N-0107', client: 'C-01', file: '2026-10-07 home visit.pdf', date: '7 October 2026', dateWritten: '07/10/2026',
    service: 'Domestic Assistance', description: 'Vacuumed and mopped the kitchen and bathroom, changed the bed linen.',
    quote: 'Vacuumed and mopped kitchen + bathroom. Changed bed linen.', provider: SUNRISE, audits: [{ at: '09:09:00' }] },
  { id: 'N-0120', client: 'C-01', file: '2026-10-20 appointment.pdf', date: '20 October 2026', dateWritten: '20/10/2026',
    service: 'Medical care (GP or specialist)', description: 'Attended a GP appointment for a blood pressure review.',
    quote: 'Saw Dr Patel at the clinic for BP review.', provider: null,
    audits: [{ at: '09:09:20', over: OUTSIDE('Medical care (GP or specialist)') }] },
  { id: 'N-0114', client: 'C-01', file: '2026-10-14 home visit (handwritten).jpg', date: '14 October 2026', dateWritten: '14/10/26',
    handwritten: true, service: 'Domestic Assistance', description: 'General house cleaning: floors, bathroom and laundry.',
    quote: 'Gen. cl[illegible], floors + bathroom, two loads of washing.', provider: SUNRISE,
    audits: [
      { at: '09:09:50', over: {
        service_approval: ['unclear', 'Could not tell what kind of service this was (\'Gen. cl…\').'],
        legibility: ['unclear', 'Part of what the audit relied on was marked illegible in the transcription.'],
      } },
      { at: '09:40:00', over: {
        legibility: ['passed', 'The unreadable words were confirmed by the service provider\'s answer at 09:40.'],
      } },
    ] },

  // C-02: garden maintenance the plan does not include
  { id: 'N-0215', client: 'C-02', file: '2026-10-15 home visit.pdf', date: '15 October 2026', dateWritten: '15/10/2026',
    service: 'Domestic Assistance', description: 'Cleaned the kitchen and living room, took out the bins.',
    quote: 'Kitchen and living room cleaned, bins out.', provider: SUNRISE, audits: [{ at: '09:12:00' }] },
  { id: 'N-0208', client: 'C-02', file: '2026-10-08 garden.pdf', date: '8 October 2026', dateWritten: '08/10/2026',
    service: 'Home maintenance', description: 'Garden maintenance: mowed the lawns and trimmed the front hedge.',
    quote: 'Mowed front and back lawns, trimmed hedge.', provider: SUNRISE, audits: [{ at: '09:12:30', over: NOT_IN_PLAN('Home maintenance') }] },
  { id: 'N-0222', client: 'C-02', file: '2026-10-22 garden.pdf', date: '22 October 2026', dateWritten: '22/10/2026',
    service: 'Home maintenance', description: 'Garden maintenance: mowed the lawns and cleared the gutters at ground level.',
    quote: 'Lawns mowed. Cleared leaves from the path and low gutters.', provider: SUNRISE, audits: [{ at: '09:13:00', over: NOT_IN_PLAN('Home maintenance') }] },

  // C-03: every note passes; the gap is what's missing
  { id: 'N-0306', client: 'C-03', file: '2026-10-06 meals.pdf', date: '6 October 2026', dateWritten: '06/10/2026',
    service: 'Meals', description: 'Delivered five prepared meals to the home.',
    quote: 'Delivered 5 x prepared meals, placed in fridge.', provider: SUNRISE, audits: [{ at: '09:31:00' }] },
  { id: 'N-0313', client: 'C-03', file: '2026-10-13 home visit.pdf', date: '13 October 2026', dateWritten: '13/10/2026',
    service: 'Domestic Assistance', description: 'General house cleaning and laundry.',
    quote: 'General clean and one load of laundry.', provider: SUNRISE, audits: [{ at: '09:31:30' }] },

  // C-04: a new plan arrives mid-run, and one date is misread
  { id: 'N-0405', client: 'C-04', file: '2026-10-05 outing.pdf', date: '5 October 2026', dateWritten: '05/10/2026',
    service: 'Social Support Individual', description: 'Accompanied shopping trip to the local supermarket.',
    quote: 'Took Frank to the supermarket for his weekly shop.', provider: SUNRISE, audits: [{ at: '09:24:00' }, { at: '09:49:00', plan: 'new' }] },
  { id: 'N-0412', client: 'C-04', file: '2026-10-12 transport.pdf', date: '12 October 2026', dateWritten: '12/10/2026',
    service: 'Transport', description: 'Drove the client to a physiotherapy appointment and home again.',
    quote: 'Drove Frank to physio and back.', provider: SUNRISE,
    audits: [{ at: '09:24:30', over: NOT_IN_PLAN('Transport') }, { at: '09:49:30', plan: 'new' }] },
  { id: 'N-0426', client: 'C-04', file: '2026-10-26 transport.pdf', date: '26 October 2026', dateWritten: '26/10/2026',
    service: 'Transport', description: 'Drove the client to the community centre and home again.',
    quote: 'Transport to community centre, return trip.', provider: SUNRISE,
    audits: [{ at: '09:25:00', over: NOT_IN_PLAN('Transport') }, { at: '09:50:00', plan: 'new' }] },
  { id: 'N-0419', client: 'C-04', file: '2026-10-19 home visit (handwritten).jpg', date: '19 January 2026', dateWritten: '19/01/26',
    handwritten: true, needsPerson: true, scan: '19/10/26',
    service: 'Domestic Assistance', description: 'Cleaned the bathroom and kitchen, mopped the hallway.',
    quote: 'Bathroom + kitchen cleaned, hallway mopped.', provider: SUNRISE,
    audits: [
      { at: '09:26:00', over: { service_date: ['unclear', 'The service date 19 January 2026 is before the support plan was generated (3 March 2026).'] } },
      { at: '09:30:00', date: '19 October 2026', dateWritten: '19/10/26 (corrected by the compliance auditor, 09:30)' },
      { at: '09:50:30', plan: 'new', date: '19 October 2026', dateWritten: '19/10/26 (corrected by the compliance auditor, 09:30)' },
    ] },
]

ACC.noteDef = (id) => ACC.noteDefs.find((n) => n.id === id)
ACC.notesOf = (client) => ACC.noteDefs.filter((n) => n.client === client)

// The six checks for one run of the rules on a note. Every reason is worded
// as the real rule words it; `over` replaces the ones that didn't pass.
function runRules(n, a) {
  const name = ACC.nameOf(n.client)
  const defaults = {
    extraction_usable: ['passed', 'The facts were read from the note and found in its own words.'],
    patient_identity: ['passed', `The note says '${name}' and the support plan says '${name}'.`],
    service_date: ['passed', `${a.date || n.date} is within the plan period.`],
    service_approval: ['passed', `${n.service} is in the support plan.`],
    provider: n.provider ? ['passed', `${n.provider} is a provider listed in the support plan.`] : ['not_applicable', 'The note does not name a provider.'],
    legibility: ['passed', 'Nothing the audit relied on was illegible.'],
  }
  return ACC.rules.map(([rule]) => {
    const [outcome, why] = (a.over && a.over[rule]) || defaults[rule]
    return { rule, outcome, why }
  })
}

const audits = ACC.noteDefs.flatMap((n) => n.audits.map((a) => ({
  at: a.at, kind: 'audited', source: 'rules', client: n.client, note: n.id, checks: runRules(n, a),
  facts: { date: a.dateWritten || n.dateWritten, provider: n.provider },
})))

// ---------- The day ----------
const day = [
  // The agent offers what it could do; the auditor picks an outcome
  { at: '09:01:00', kind: 'suggested', source: 'agent',
    text: 'October has closed, and every client\'s notes for the month are in. What would you like me to do?',
    options: [
      { label: 'Audit all of October', detail: 'All 40 clients. Chase anything missing and build the evidence pack.' },
      { label: 'Audit October, don\'t chase', detail: 'Check every note against its plan and report back.' },
      { label: 'Only the handwritten notes', detail: 'Go through the ones most likely to be misread.' },
    ] },
  { at: '09:05:00', kind: 'delegated', source: 'auditor',
    step: { who: 'auditor', do: 'Pick what the agent should do', pick: 0, avail: '09:01:00', quiet: true } },
  { at: '09:05:00', kind: 'planned', source: 'agent' },
  { at: '09:06:00', kind: 'started', source: 'agent' },

  // A note that can't be read. The question is the provider's, but the agent
  // holds it: a provider hears from it once, when it has read all their notes.
  { at: '09:10:00', kind: 'held', source: 'agent', client: 'C-01', note: 'N-0114',
    tells: { auditor: `${N('C-01')}: I couldn't read the service on a handwritten note. I'll ask the provider who wrote it, together with anything else I need from them, once I've read all their notes.` } },

  // A service the plan doesn't include: the agent asks the client if it happened
  { at: '09:14:00', kind: 'asked', source: 'agent', id: 'Q-2', to: 'client', client: 'C-02',
    text: `Hello ${F('C-02')}. I'm checking that the care recorded for you in October matches your support plan. Did someone do garden maintenance at your home on 8 and 22 October?`,
    options: [{ label: 'Yes, both days' }, { label: 'Only one of them' }, { label: 'No' }],
    waiting: 'Asked whether two visits happened',
    tells: { auditor: `${N('C-02')}: two October notes record garden maintenance, which isn't in his support plan, so they are Not approved. I'm asking ${F('C-02')} whether the visits happened.` } },
  { at: '09:18:00', kind: 'answered', source: 'client', id: 'Q-2', pick: 0,
    step: { who: 'client', do: 'Answer the agent', pick: 0, avail: '09:14:00', quiet: true } },
  // The plan is the client's, so asking for a review is theirs to approve
  { at: '09:18:00', kind: 'asked', source: 'agent', id: 'Q-3', to: 'client', client: 'C-02',
    text: 'Thank you. Garden maintenance isn\'t in your support plan, so those two visits can\'t be approved as they stand. Would you like me to ask My Aged Care to review your plan so it can be included?',
    options: [{ label: 'Yes, ask for a review' }, { label: 'No thanks' }, { label: 'I\'d like someone to call me' }],
    waiting: 'Asked whether to request a plan review' },
  { at: '09:22:00', kind: 'answered', source: 'client', id: 'Q-3', pick: 0,
    step: { who: 'client', do: 'Decide about the plan review', pick: 0, avail: '09:18:00', quiet: true } },
  { at: '09:22:00', kind: 'sent', source: 'agent', approval: 'A-1', client: 'C-02', type: 'Plan review request', by: 'the client',
    to: 'My Aged Care assessor', subject: 'Support plan review',
    why: 'Two October notes record garden maintenance, which this plan does not include. The client confirmed both visits happened and asked for a review.',
    notes: ['N-0208', 'N-0222'],
    lines: [
      `${N('C-02')} asks for a review of his support plan.`,
      'Two progress notes in October (8 and 22 October) record garden maintenance by Sunrise Home Care. He confirms both visits happened.',
      'The current plan, generated 20 January 2026, does not include Home maintenance.',
      'Please review the plan to include Home maintenance (Garden Maintenance).',
    ],
    tells: { auditor: `${F('C-02')} confirmed both visits happened and asked for a plan review. I sent the request to My Aged Care on his say-so. The two notes stay Not approved until the plan changes. I'll tell the provider when I send them my questions.` } },

  // Every note is read: the provider gets one message with everything in it.
  // They answer one question at a time; what they only need to know comes last.
  { at: '09:36:00', kind: 'batched', source: 'agent', to: 'provider', questions: 2, notices: 1,
    text: 'I\'ve been through October\'s notes for your clients. I have 2 questions, and 1 thing to tell you.',
    tells: { auditor: `I've read every note, so I've sent the provider my questions in one message: ${N('C-01')}'s unreadable note, and ${N('C-03')}, whose plan includes occupational therapy every fortnight but has no October notes for it.` } },
  { at: '09:36:00', kind: 'asked', source: 'agent', id: 'Q-1', to: 'provider', client: 'C-01', note: 'N-0114', instruction: 'ask_provider', batch: { n: 1, of: 2 },
    text: `Your note for ${N('C-01')} on 14 October: the handwriting for the service is hard to read. Which service was this visit?`,
    options: [{ label: 'Domestic Assistance' }, { label: 'Meals' }, { label: 'Not sure, I\'ll check' }],
    waiting: 'Asked one question about a note they wrote' },
  { at: '09:36:00', kind: 'asked', source: 'agent', id: 'Q-4', to: 'provider', client: 'C-03', batch: { n: 2, of: 2 },
    text: `${N('C-03')}'s support plan includes occupational therapy every fortnight, but I have no October notes for it. The last one is dated 29 September. Were visits delivered in October?`,
    options: [{ label: 'No visits happened' }, { label: 'Yes, the notes are missing' }, { label: 'Not sure, I\'ll check' }],
    waiting: 'Asked whether planned visits were delivered' },
  { at: '09:40:00', kind: 'answered', source: 'provider', id: 'Q-1', pick: 0,
    step: { who: 'provider', do: 'Answer the first question', pick: 0, avail: '09:36:00', quiet: true },
    tells: { auditor: `The provider answered “Domestic Assistance”. The rules ran again and approved ${F('C-01')}'s note.` } },
  { at: '09:44:00', kind: 'answered', source: 'provider', id: 'Q-4', pick: 0, reply: 'Thank you. I\'ve recorded that for the auditor.',
    step: { who: 'provider', do: 'Answer the second question', pick: 0, avail: '09:40:00', quiet: true } },
  { at: '09:44:00', kind: 'gap_recorded', source: 'agent', client: 'C-03', service: 'Allied Health and Therapy Services (Occupational Therapy)',
    text: 'Planned fortnightly. No visits were delivered in October, confirmed by the provider at 09:44. Last recorded visit: 29 September 2026.',
    tells: { auditor: `The provider confirmed no occupational therapy visits happened for ${F('C-03')} in October. I've recorded it in the pack as planned care not delivered.` } },
  { at: '09:44:00', kind: 'told', source: 'agent', to: 'provider', client: 'C-02',
    text: `One thing to tell you. ${N('C-02')}: garden maintenance on 8 and 22 October isn't in his support plan, so those two visits can't be approved yet. He has asked My Aged Care to review his plan. That's everything for October.` },

  // A new plan arrives mid-run: only this client is checked again
  { at: '09:48:00', kind: 'plan_uploaded', source: 'provider', client: 'C-04',
    step: { who: 'provider', do: 'Send the new support plan to the agent', say: `New support plan for ${N('C-04')}, generated 1 October.`, attach: 'Support plan 2026-10-01.pdf', avail: '09:45:30', quiet: true } },
  { at: '09:48:00', kind: 'plan_read', source: 'agent', client: 'C-04', added: ['Transport'],
    tells: { auditor: `The provider sent a new support plan for ${N('C-04')}: Transport added. I'm checking ${F('C-04')}'s notes again, and nobody else's.` } },
  { at: '09:51:00', kind: 'rechecked', source: 'agent', client: 'C-04', flipped: ['N-0412', 'N-0426'],
    tells: { auditor: `${F('C-04')}'s re-check is done: 2 notes changed from Not approved to Approved.` } },

  // The agent won't guess at a date it may have misread: the auditor says what the handwriting reads
  { at: '09:30:00', kind: 'corrected', source: 'auditor', client: 'C-04', note: 'N-0419', field: 'Service date', from: '19/01/26', to: '19/10/26',
    step: { who: 'auditor', do: 'The scan reads 19/10/26: correct the service date', verb: 'Correct to 19/10/26', pick: 0, avail: '09:26:00', quiet: true },
    tells: { auditor: `Thanks. With the date corrected, the rules approved ${F('C-04')}'s note.` } },

  // The finished artefact
  { at: '09:55:00', kind: 'finished', source: 'agent' },
  { at: '09:58:00', kind: 'signed', source: 'auditor',
    step: { who: 'auditor', do: 'Sign the evidence pack', verb: 'Sign', avail: '09:55:00', quiet: true },
    tells: { auditor: 'Evidence pack signed and filed.' } },
]

ACC.scenario = [...day, ...audits].sort((a, b) => ACC.sec(a.at) - ACC.sec(b.at))

// The beats of the day: the times something changes that a person would notice.
// A note being checked is not one, unless it is the note the agent stops on.
ACC.beats = [...new Set(ACC.scenario
  .filter((e) => e.kind !== 'audited' || (ACC.noteDef(e.note).needsPerson && e.at === ACC.noteDef(e.note).audits[0].at))
  .map((e) => ACC.sec(e.at)))]
