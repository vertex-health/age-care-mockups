// Client names, kept apart from the event log (shared/scenario.js), which
// names clients by ID only. Every name here is made up.
window.ACC = window.ACC || {}

ACC.personal = {
  'C-01': { name: 'Margaret Ellis' },
  'C-02': { name: 'Harold Nguyen' },
  'C-03': { name: 'Dorothy Walsh' },
  'C-04': { name: 'Frank Rossi' },
}

// The 36 clients outside the scripted story (shared/mock.js).
const FIRST = ['Alan', 'Beryl', 'Colin', 'Daphne', 'Edwin', 'Fay', 'Gordon', 'Hazel', 'Ivan', 'Joyce', 'Keith', 'Lorna']
const LAST = ['Abbott', 'Brennan', 'Castellano', 'Dimitriou', 'Evans', 'Fong', 'Garcia', 'Hughes', 'Ibrahim']
for (let i = 0; i < 36; i++) {
  ACC.personal[`C-${String(i + 5).padStart(2, '0')}`] = { name: `${FIRST[i % FIRST.length]} ${LAST[(i * 5 + Math.floor(i / 12)) % LAST.length]}` }
}

ACC.nameOf = (id) => ACC.personal[id].name
