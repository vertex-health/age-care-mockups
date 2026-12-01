// Design notes and glossary cards: the mockup explaining itself.
//   .acc-note        commentary about the mockup (mock data, invented, open).
//                    Hidden with the Notes switch in the mockup bar.
//   .acc-note-chip   a small "◇ made up" chip; its data-note explains on hover.
//   .acc-note-mark   the same, as a bare ◇ beside a message.
//   [data-term=key]  a dotted underline with the glossary's meaning on hover.
//   [data-hint]      a hint on one of the mockup's own controls; always shown.
window.ACC = window.ACC || {}

ACC.notes = {
  on: () => !document.documentElement.classList.contains('acc-notes-off'),
  toggle() {
    const off = document.documentElement.classList.toggle('acc-notes-off')
    try { localStorage.setItem('acc-notes', off ? 'off' : 'on') } catch (e) {}
    return !off
  },
}

function defineTerms(root) {
  root.querySelectorAll('[data-term]').forEach((el) => {
    const g = ACC.glossary && ACC.glossary[el.dataset.term]
    if (!g || el.dataset.def === `${g[0]}: ${g[1]}`) return
    el.dataset.def = `${g[0]}: ${g[1]}`
    el.classList.add('acc-term')
  })
}

// One floating card for every term and note chip, placed by its box, so a
// table that scrolls never clips it. Nothing shows with notes off.
let card
document.addEventListener('mouseover', (ev) => {
  const el = ev.target.closest && ev.target.closest('.acc-term, .acc-note-chip, .acc-note-mark, [data-hint]')
  if (!card) { card = document.createElement('div'); card.className = 'acc-term-card'; document.body.append(card) }
  // A hint on one of the mockup's own controls always shows; design notes and
  // terms show only while notes are on.
  if (!el || (!el.dataset.hint && !ACC.notes.on())) { card.style.display = 'none'; return }
  card.textContent = el.dataset.hint || el.dataset.def || el.dataset.note
  const r = el.getBoundingClientRect()
  card.style.display = 'block'
  card.style.left = `${Math.min(r.left, window.innerWidth - 280)}px`
  card.style.top = `${r.bottom + 6}px`
})

let queued = false
function pass() {
  queued = false
  defineTerms(document.body)
}
ACC.notes.refresh = () => { if (!queued) { queued = true; requestAnimationFrame(pass) } }
document.addEventListener('DOMContentLoaded', () => {
  new MutationObserver(ACC.notes.refresh).observe(document.body, { childList: true, subtree: true })
  ACC.notes.refresh()
})
