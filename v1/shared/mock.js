// The 36 clients outside the scripted story. They are not in the event log:
// each one's part of the run moves by the clock alone, and every number here
// is made up. Their rows can't be opened.
window.ACC = window.ACC || {}

const RUN_START = 9 * 3600 + 6 * 60   // 09:06, when the run starts
const STAGGER = 40                    // a new client starts every 40 s
const READ_PER_NOTE = 8               // seconds to read one note
const CHECK = 3 * 60                  // seconds to check a client's notes against the plan

function mockClient(i) {
  const total = 22 + ((i * 7) % 17)
  const counts = {
    needs_review: i % 6 === 2 ? 2 : i % 4 === 1 ? 1 : 0,
    not_approved: i % 9 === 4 ? 2 : i % 5 === 3 ? 1 : 0,
    outside_plan_scope: i % 7 === 5 ? 2 : i % 3 === 0 ? 1 : 0,
  }
  counts.approved = total - counts.needs_review - counts.not_approved - counts.outside_plan_scope
  const start = RUN_START + i * STAGGER
  return { id: `C-${String(i + 5).padStart(2, '0')}`, total, counts, start, readEnd: start + total * READ_PER_NOTE }
}

const CLIENTS = Array.from({ length: 36 }, (_, i) => mockClient(i))

ACC.mock = {
  rows(t) {
    return CLIENTS.map((c) => {
      const read = Math.max(0, Math.min(c.total, Math.floor((t - c.start) / READ_PER_NOTE)))
      const q = Math.max(0, Math.min(1, (t - c.readEnd) / CHECK))
      // Part-way through checking, each result shows its share so far.
      const counts = { needs_review: 0, not_approved: 0, outside_plan_scope: 0, approved: 0 }
      const checked = Math.floor(c.total * q)
      for (const k of ['needs_review', 'not_approved', 'outside_plan_scope']) counts[k] = q === 1 ? c.counts[k] : Math.floor(c.counts[k] * q)
      counts.approved = checked - counts.needs_review - counts.not_approved - counts.outside_plan_scope
      const step = t < c.start ? 'queued' : t < c.readEnd ? 'reading' : q < 1 ? 'checking' : 'done'
      return { id: c.id, name: ACC.nameOf(c.id), scripted: false, total: c.total, read, counts, step, pause: null }
    })
  },
}
