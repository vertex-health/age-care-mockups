// The Tend response page a Respond button in an email opens in the browser:
// what the request is about, then each question with its answers and a
// submit button. Submitting is the person's next step in the scripted day.
// Reads a form from the model in shared/views/email.js.
window.ACC = window.ACC || {}

;(() => {
  const NOTE = 'Invented. A response page for this person and this request only, opened from the link in their email. Here the scripted answer is chosen for you: submit it to carry on.'

  ACC.tendRespondHtml = (who) => `
        <div class="h-full overflow-y-auto bg-slate-50">
          <template x-for="f in [openedForm('${who}')].filter(Boolean)" :key="f.id">
            <div class="min-h-full">
              <header class="flex items-center gap-2.5 border-b border-slate-200 bg-white px-8 py-3">
                ${ACC.logo('h-8 w-8 rounded-lg')}<span class="text-lg font-semibold tracking-tight text-slate-900">${ACC.app}</span>
                <span class="ml-auto flex items-center gap-1.5 text-xs text-slate-500">Secure response · <span x-text="'Ref ' + f.ref"></span> <span class="acc-note-mark" data-note="${NOTE}">◇</span></span>
              </header>
              <main class="mx-auto max-w-2xl space-y-5 px-6 py-8">
                <div class="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900" :class="f.open ? 'hidden' : ''">
                  <span class="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-600 text-xs text-white">✓</span>
                  <span>Thank you. Your response has been recorded. You can close this page.</span>
                </div>
                <div>
                  <h1 class="text-2xl font-semibold text-slate-900" x-text="f.title"></h1>
                  <p class="mt-1.5 text-slate-600" x-text="f.intro"></p>
                </div>
                <dl class="grid grid-cols-[150px_minmax(0,1fr)] overflow-hidden rounded-lg border border-slate-200 bg-white text-sm">
                  <template x-for="(d, i) in f.details" :key="'d' + i">
                    <div class="contents"><dt class="border-b border-slate-100 bg-slate-50 px-4 py-2 font-medium text-slate-600" x-text="d[0]"></dt><dd class="border-b border-slate-100 px-4 py-2 text-slate-900" x-text="d[1]"></dd></div>
                  </template>
                </dl>
                <template x-if="f.scan">
                  <figure class="rounded-lg border border-slate-200 bg-white p-4">
                    <figcaption class="text-xs font-medium uppercase tracking-wide text-slate-500">Scanned note (excerpt)</figcaption>
                    <div class="mt-2 rounded bg-[#fbf8ef] px-5 py-4 font-serif text-2xl italic text-slate-800 ring-1 ring-amber-100" x-text="f.scan"></div>
                  </figure>
                </template>
                <template x-for="q in f.questions" :key="q.key">${_questionHtml()}</template>
              </main>
              <footer class="border-t border-slate-200 px-8 py-4 text-center text-xs text-slate-500">Your response is sent securely to ${ACC.app} and recorded with the audit. · <span class="underline">Privacy</span> · <span class="underline">Help</span></footer>
            </div>
          </template>
        </div>`

  // One question: answered, or open with its answers. The scripted answer is
  // blue once it is due, and only then can it be submitted. Reads `q`.
  const _questionHtml = () => `
                  <section class="rounded-lg border bg-white p-5" :class="q.chosen == null && q.pick != null ? 'border-amber-300 ring-2 ring-amber-200' : 'border-slate-200'">
                    <template x-if="q.heading"><div class="text-xs font-semibold uppercase tracking-wide text-slate-500" x-text="q.heading"></div></template>
                    <template x-if="q.text"><p class="mt-1 font-medium text-slate-900" x-text="q.text"></p></template>
                    <template x-if="q.chosen != null">
                      <div class="mt-3 flex items-start gap-2 text-sm text-slate-700">
                        <span class="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-600 text-[10px] text-white">✓</span>
                        <span><span class="font-medium text-slate-900" x-text="q.confirm ? 'Signed' : q.answer"></span><span class="text-slate-500" x-text="' · submitted at ' + q.answeredAt"></span></span>
                      </div>
                    </template>
                    <template x-if="q.chosen == null">
                      <div class="mt-3 space-y-2">
                        <template x-for="(o, k) in q.options" :key="k">
                          <div class="flex items-start gap-3 rounded-md border px-3.5 py-2.5" :class="q.pick === k ? 'border-blue-600 bg-blue-50' : 'border-slate-200 text-slate-500'">
                            <span class="mt-0.5 grid h-4 w-4 shrink-0 place-items-center border-2" :class="[q.confirm ? 'rounded-sm' : 'rounded-full', q.pick === k ? 'border-blue-600 bg-blue-600' : 'border-slate-300']"><span class="h-1.5 w-1.5 rounded-full bg-white" :class="q.pick === k ? '' : 'hidden'"></span></span>
                            <span><span class="block" :class="q.pick === k ? 'font-medium text-slate-900' : ''" x-text="o.label"></span><span class="block text-xs text-slate-500" x-show="o.detail" x-text="o.detail"></span></span>
                          </div>
                        </template>
                        <div class="flex items-center gap-3 pt-2">
                          <button class="rounded-md px-5 py-2.5 text-sm font-semibold" :class="q.pick != null ? 'bg-blue-600 text-white hover:bg-blue-500' : 'cursor-not-allowed border border-dashed border-slate-300 text-slate-400'" :disabled="q.pick == null" @click="jumpTo(q.next)" x-text="q.submit"></button>
                          <span class="text-xs text-slate-500" x-text="q.pick != null ? 'Your next step in the scripted day' : 'Not yet in the scripted day'"></span>
                        </div>
                      </div>
                    </template>
                  </section>`
})()
