// The look, matched to the real web app (apps/web): Poppins, Tailwind's slate
// greys on a slate-200 page, blue-600 for the one interactive accent, and the
// app's own badge colours for results (shared/status.js).
//
// Loaded right after the Tailwind CDN script, which reads `tailwind.config`.
window.ACC = window.ACC || {}

// Design notes show unless the viewer turned them off (remembered per browser).
// Set before the page paints, so hidden notes never flash.
try { if (localStorage.getItem('acc-notes') === 'off') document.documentElement.classList.add('acc-notes-off') } catch (e) {}
// Violet is not a meaning: it marks design notes, commentary about the mockup.
document.documentElement.style.setProperty('--acc-note', '#8b5cf6')
document.documentElement.style.setProperty('--acc-note-ink', '#6d28d9')

tailwind.config = {
  theme: { extend: { fontFamily: { sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'] } } },
}

// Shared class fragments, copied from the app's Card and Button components.
ACC.cls = {
  card: 'rounded-lg border border-slate-200 bg-white',
  title: 'text-lg font-medium text-slate-900',
  label: 'text-xs font-medium uppercase tracking-wide text-slate-500',
  muted: 'text-sm text-slate-500',
  primaryButton: 'rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700',
  secondaryButton: 'rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50',
  // A phone-shaped frame, sized so three fit across a 1280px page. Content
  // scrolls inside `phoneScreen`.
  phoneFrame: 'flex w-[360px] shrink-0 flex-col overflow-hidden rounded-[44px] border-[10px] border-slate-900 bg-white h-[min(720px,calc(100vh_-_150px))]',
  phoneStatus: 'flex shrink-0 items-center justify-between px-6 pb-1 pt-2.5 text-xs font-semibold',
  phoneScreen: 'min-h-0 flex-1 overflow-y-auto',
}
