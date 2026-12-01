// One table for every label and meaning a mockup shows. Result labels, badge
// colours, check names and outcome colours are the real app's
// (apps/web/src/features/audit/auditPresentation.ts).
window.ACC = window.ACC || {}

ACC.tones = {
  go: 'bg-emerald-100 text-emerald-800',
  caution: 'bg-amber-100 text-amber-800',
  warning: 'bg-red-100 text-red-800',
  info: 'bg-blue-100 text-blue-800',
  neutral: 'bg-slate-200 text-slate-700',
  quiet: 'bg-slate-100 text-slate-500', // nothing asserted yet
}

ACC.pill = (tone) => `inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${ACC.tones[tone]}`

// The six checks, in the order the rules run them.
ACC.rules = [
  ['extraction_usable', 'Note could be read'],
  ['patient_identity', 'Client identity'],
  ['service_date', 'Service date'],
  ['service_approval', 'Service approved by plan'],
  ['provider', 'Provider'],
  ['legibility', 'Legibility'],
]

// Listed the way the app orders them: what needs a person first.
ACC.results = ['needs_review', 'not_approved', 'outside_plan_scope', 'approved']

ACC.status = {
  result: {
    needs_review: { label: 'Needs review', tone: 'caution', ink: 'text-amber-700', meaning: 'Unclear or did not match. A person must check it.' },
    not_approved: { label: 'Not approved', tone: 'warning', ink: 'text-red-700', meaning: 'An aged care service this plan does not include.' },
    outside_plan_scope: { label: 'Outside the plan', tone: 'neutral', ink: 'text-slate-600', meaning: 'Care a plan never covers, such as a GP visit.' },
    approved: { label: 'Approved', tone: 'go', ink: 'text-emerald-700', meaning: 'Every check passed.' },
  },
  outcome: {
    passed: { label: 'Passed', ink: 'text-emerald-700', row: '' },
    failed: { label: 'Failed', ink: 'text-red-700', row: 'bg-red-50' },
    unclear: { label: 'Unclear', ink: 'text-amber-700', row: 'bg-amber-50' },
    not_applicable: { label: 'Not applicable', ink: 'text-slate-500', row: '' },
    not_approved: { label: 'Not approved', ink: 'text-red-700', row: 'bg-red-50' },
    outside_plan_scope: { label: 'Outside the plan', ink: 'text-slate-600', row: 'bg-slate-100' },
  },
  // Where a client's part of the run stands.
  step: {
    queued: { label: 'Queued', tone: 'quiet' },
    reading: { label: 'Reading notes', tone: 'info' },
    checking: { label: 'Checking against plan', tone: 'info' },
    rechecking: { label: 'Re-checking: new plan', tone: 'info' },
    waiting: { label: 'Waiting on a person', tone: 'caution' },
    done: { label: 'Done', tone: 'go' },
  },
  // The run as a whole.
  run: {
    none: { label: 'Not started', tone: 'quiet' },
    running: { label: 'Running', tone: 'info' },
    finished: { label: 'Finished: ready to sign', tone: 'caution' },
    signed: { label: 'Signed', tone: 'go' },
  },
  // Who or what an event came from (the event log).
  source: {
    agent: { label: 'Agent', tone: 'info' },
    rules: { label: 'Rules', tone: 'neutral' },
    auditor: { label: 'Auditor', tone: 'go' },
    provider: { label: 'Provider', tone: 'go' },
    client: { label: 'Client', tone: 'go' },
  },
}
