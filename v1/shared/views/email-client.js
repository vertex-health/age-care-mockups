// The email view's markup: one browser window per person, with a webmail tab
// laid out like a typical web mail client (sidebar, message list, open
// message), and a Tend tab once they follow a Respond link. Reads the model
// built in shared/views/email.js; the Tend tab is shared/views/tend-respond.js.
window.ACC = window.ACC || {}

;(() => {
  const NOTE = {
    optional: 'Optional. Email is a second way to reach Tend for people who won\'t install anything: providers, clients and family. The app stays the primary design. The same questions arrive here, in step with the phones.',
    client: 'A generic web mail client, drawn for this mockup. It is not modelled on any one product.',
    noReply: 'Design decision. Tend\'s emails come from a no-reply address and are never answered by replying. Every answer goes through a response page, so it is recorded against the right question and person.',
    respond: 'Invented. Each Respond button is a link for this person and this request only. It opens a Tend response page in the browser; nothing is answered from inside the email.',
    names: 'Design decision. Emails to the auditor and provider name clients by first name and initial, with their client ID, because email can be forwarded. The auditor\'s name is made up.',
    intake: 'Invented. Tend accepts a support plan sent to its document address only from the provider\'s known address, and reads it as if it had been uploaded.',
  }

  const ICON = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    inbox: '<path d="M4 13h4l2 3h4l2-3h4"/><rect x="4" y="5" width="16" height="14" rx="2"/>',
    star: '<path d="m12 4 2.4 5 5.6.6-4.2 3.8 1.2 5.5L12 16l-5 2.9 1.2-5.5L4 9.6 9.6 9 12 4Z"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    send: '<path d="m4 12 16-8-6 16-2.5-6.5L4 12Z"/>',
    file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
    back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
    archive: '<rect x="4" y="5" width="16" height="4" rx="1"/><path d="M6 9v10h12V9M10 13h4"/>',
    trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
    reply: '<path d="M10 8 5 12l5 4"/><path d="M5 12h9a5 5 0 0 1 5 5v1"/>',
    forward: '<path d="m14 8 5 4-5 4"/><path d="M19 12h-9a5 5 0 0 0-5 5v1"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    refresh: '<path d="M19 12a7 7 0 1 1-2-4.9M19 4v4h-4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
  }
  const _icon = (d, cls = 'h-5 w-5') => `<svg class="${cls} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`

  ACC.emailToggleHtml = () => `<button class="rounded-full px-3 py-1" :class="emailOpen ? 'bg-white text-slate-900' : 'bg-slate-800 hover:bg-slate-700'" @click="emailOpen = !emailOpen; if (emailOpen) setTimeout(() => document.getElementById('email').scrollIntoView({ block: 'start' }), 60)" x-text="emailOpen ? 'Close email view' : 'Open email view'" data-hint="Optional: Tend by email, for people who won't install an app. Each person's inbox, and the Tend page they answer on, in step with the phones."></button>`

  ACC.emailHtml = () => `
<div id="email" class="mx-auto mt-6 max-w-6xl scroll-mt-14 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xl" :class="emailOpen ? '' : 'hidden'">
  <div class="flex flex-wrap items-center gap-2 bg-slate-900 px-4 py-2 text-sm text-slate-100">
    <span class="mr-1 text-xs font-medium uppercase tracking-wide text-slate-400" data-hint="Mockup control: whose computer to look at. Each person gets only their own email.">Whose inbox</span>
    ${['auditor', 'provider', 'client'].map(_whoTabHtml).join('')}
    <span class="flex-1"></span>
    <span class="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium">Optional: by email</span>
    <button class="rounded-md px-2 py-1 text-slate-300 hover:bg-slate-800" @click="emailOpen = false">Close ✕</button>
  </div>
  <p class="acc-note mx-5 my-3 text-sm">Optional, not the primary design. The app stays the main way to work with Tend. Email is for people who won't install anything: Tend sends formal notices, and each Respond button opens a Tend page in the browser to answer on. <span class="acc-note-mark" data-note="${NOTE.optional}">◇</span></p>
  ${['auditor', 'provider', 'client'].map(_browserHtml).join('')}
</div>`

  function _whoTabHtml(who) {
    const p = ACC.people[who]
    return `
    <button class="flex items-center gap-2 rounded-full px-3 py-1" :class="emailWho === '${who}' ? 'bg-white text-slate-900' : 'bg-slate-800 hover:bg-slate-700'" @click="emailWho = '${who}'">
      <span>${p.owner}</span>
      <span class="rounded-full bg-amber-100 px-1.5 text-xs font-medium text-amber-800" :class="v.email.${who}.needs ? '' : 'hidden'" x-text="v.email.${who}.needs"></span>
    </button>`
  }

  // One person's browser: tabs, address bar, then the mail client or the Tend page.
  function _browserHtml(who) {
    return `
  <div :class="emailWho === '${who}' ? '' : 'hidden'">
    <div class="flex items-end gap-1 bg-slate-200 px-3 pt-2">
      <span class="mb-2 mr-2 flex gap-1.5"><span class="h-3 w-3 rounded-full bg-slate-400/60"></span><span class="h-3 w-3 rounded-full bg-slate-400/60"></span><span class="h-3 w-3 rounded-full bg-slate-400/60"></span></span>
      <button class="flex w-56 items-center gap-2 rounded-t-lg px-3 py-1.5 text-left text-xs" :class="emailTab.${who} === 'mail' ? 'bg-white text-slate-900' : 'text-slate-600 hover:bg-slate-100'" @click="showMailTab('${who}')">
        ${_icon(ICON.mail, 'h-4 w-4 text-rose-500')}<span class="truncate" x-text="'Inbox' + (unreadCount('${who}') ? ' (' + unreadCount('${who}') + ')' : '') + ' – ${ACC.emailMailbox(who).address}'"></span>
      </button>
      <template x-if="openedForm('${who}')">
        <button class="flex w-56 items-center gap-2 rounded-t-lg px-3 py-1.5 text-left text-xs" :class="emailTab.${who} === 'respond' ? 'bg-white text-slate-900' : 'text-slate-600 hover:bg-slate-100'" @click="emailTab = { ...emailTab, ${who}: 'respond' }">
          ${ACC.logo('h-4 w-4 rounded')}<span class="truncate" x-text="'Tend – ' + openedForm('${who}').title"></span>
        </button>
      </template>
    </div>
    <div class="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-1.5">
      <span class="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">${_icon(ICON.lock, 'h-3.5 w-3.5 text-slate-500')}<span class="truncate" x-text="emailTab.${who} === 'respond' && openedForm('${who}') ? openedForm('${who}').url : 'mail.example.com/inbox'"></span></span>
    </div>
    <div class="h-[680px]">
      <div class="h-full" :class="emailTab.${who} === 'mail' ? '' : 'hidden'">${_mailClientHtml(who)}</div>
      <div class="h-full" :class="emailTab.${who} === 'respond' ? '' : 'hidden'">${ACC.tendRespondHtml(who)}</div>
    </div>
  </div>`
  }

  function _mailClientHtml(who) {
    const box = ACC.emailMailbox(who)
    return `
      <div class="relative flex h-full flex-col bg-[#f6f8fc] text-[14px] text-slate-800">
        <div class="flex shrink-0 items-center gap-4 px-4 py-2">
          <span class="text-slate-600">${_icon(ICON.menu)}</span>
          <span class="flex w-40 items-center gap-2 text-[20px] text-slate-600">${_icon(ICON.mail, 'h-7 w-7 text-rose-500')}Mail <span class="acc-note-mark" data-note="${NOTE.client}">◇</span></span>
          <span class="flex max-w-xl flex-1 items-center gap-3 rounded-full bg-[#e9eef6] px-4 py-2.5 text-slate-500">${_icon(ICON.search)}Search mail</span>
          <span class="flex-1"></span>
          <span class="grid h-8 w-8 place-items-center rounded-full bg-teal-700 text-sm font-medium text-white" title="${box.name} · ${box.address}">${box.letter}</span>
        </div>
        <div class="grid min-h-0 flex-1 grid-cols-[210px_minmax(0,1fr)] pb-3 pr-3">
          ${_sidebarHtml(who)}
          <div class="min-h-0 overflow-hidden rounded-2xl bg-white">
            <div class="h-full" :class="openedEmail('${who}') ? 'hidden' : ''">${_listHtml(who)}</div>
            <template x-for="m in [openedEmail('${who}')].filter(Boolean)" :key="m.id">${_messageHtml(who)}</template>
          </div>
        </div>
        ${_composeHtml(who)}
      </div>`
  }

  function _sidebarHtml(who) {
    const item = (folder, icon, label, count = '') => `
            <button class="flex w-full items-center gap-4 rounded-r-full py-1.5 pl-6 pr-3 text-left" :class="emailFolder.${who} === '${folder}' ? 'bg-[#d3e3fd] font-semibold text-slate-900' : 'text-slate-700 hover:bg-slate-200/60'" @click="showFolder('${who}', '${folder}')">
              ${_icon(icon, 'h-[18px] w-[18px]')}<span class="flex-1">${label}</span><span class="text-xs font-semibold" x-text="${count || "''"}"></span>
            </button>`
    const still = (icon, label, count = '') => `
            <span class="flex items-center gap-4 py-1.5 pl-6 pr-3 text-slate-700">${_icon(icon, 'h-[18px] w-[18px]')}<span class="flex-1">${label}</span><span class="text-xs font-semibold" x-text="${count || "''"}"></span></span>`
    return `
          <nav class="min-h-0 overflow-y-auto pr-2">
            <span class="mb-3 ml-2 inline-flex items-center gap-3 rounded-2xl bg-[#c2e7ff] px-5 py-3.5 font-medium text-slate-800">${_icon(ICON.pencil)}Compose</span>
            ${item('inbox', ICON.inbox, 'Inbox', `unreadCount('${who}') || ''`)}
            ${still(ICON.star, 'Starred')}
            ${still(ICON.clock, 'Snoozed')}
            ${item('sent', ICON.send, 'Sent')}
            ${still(ICON.file, 'Drafts', `v.email.${who}.draft ? '1' : ''`)}
          </nav>`
  }

  // The message list: one row per email, unread in bold on white.
  function _listHtml(who) {
    return `
              <div class="flex h-full flex-col">
                <div class="flex shrink-0 items-center gap-4 border-b border-slate-100 px-4 py-2 text-slate-500">
                  <span class="h-4 w-4 rounded-sm border border-slate-400"></span>${_icon(ICON.refresh, 'h-[18px] w-[18px]')}
                  <span class="flex-1"></span>
                  <span class="text-xs" x-text="emailFolderList('${who}').length ? '1–' + emailFolderList('${who}').length + ' of ' + emailFolderList('${who}').length : ''"></span>
                </div>
                <div class="min-h-0 flex-1 overflow-y-auto">
                  <p class="px-6 py-16 text-center text-slate-400" :class="emailFolderList('${who}').length ? 'hidden' : ''" x-text="emailFolder.${who} === 'sent' ? 'No sent messages.' : 'Your inbox is empty.'"></p>
                  <template x-for="m in emailFolderList('${who}')" :key="m.id">
                    <button class="grid w-full grid-cols-[auto_auto_170px_minmax(0,1fr)_auto] items-center gap-3 border-b border-slate-100 px-4 py-2 text-left hover:shadow-[inset_1px_0_0_#dadce0,inset_-1px_0_0_#dadce0,0_1px_2px_rgba(60,64,67,.3)]" :class="[isUnread('${who}', m) ? 'bg-white' : 'bg-[#f2f6fc]', m.fresh ? 'acc-pop' : '']" @click="openEmail('${who}', m.id)">
                      <span class="h-4 w-4 rounded-sm border border-slate-400"></span>
                      <span class="text-slate-300">${_icon(ICON.star, 'h-[18px] w-[18px]')}</span>
                      <span class="truncate" :class="isUnread('${who}', m) ? 'font-bold text-slate-900' : 'text-slate-700'" x-text="m.from === 'tend' ? 'Tend' : 'To: ' + m.to"></span>
                      <span class="flex min-w-0 items-center gap-2">
                        <span class="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800" :class="m.needsYou ? '' : 'hidden'">Needs you</span>
                        <span class="truncate"><span :class="isUnread('${who}', m) ? 'font-bold text-slate-900' : 'text-slate-800'" x-text="m.subject"></span><span class="text-slate-500" x-text="' – ' + m.snippet"></span></span>
                      </span>
                      <span class="pl-2 text-xs" :class="isUnread('${who}', m) ? 'font-bold text-slate-900' : 'text-slate-500'" x-text="m.time"></span>
                    </button>
                  </template>
                </div>
              </div>`
  }

  // One open message: from Tend, laid out as an HTML email; or the person's own sent mail.
  function _messageHtml(who) {
    const box = ACC.emailMailbox(who)
    return `
              <div class="flex h-full flex-col">
                <div class="flex shrink-0 items-center gap-5 border-b border-slate-100 px-4 py-2 text-slate-600">
                  <button class="rounded-full p-1 hover:bg-slate-100" @click="closeEmail('${who}')" title="Back">${_icon(ICON.back)}</button>
                  ${_icon(ICON.archive)}${_icon(ICON.trash)}
                </div>
                <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-8">
                  <div class="flex items-center gap-3 pb-4 pl-12 pt-4">
                    <h3 class="text-[22px] text-slate-900" x-text="m.subject"></h3>
                    <span class="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600" x-text="m.from === 'tend' ? 'Inbox' : 'Sent'"></span>
                  </div>
                  <div class="flex items-start gap-3">
                    <template x-if="m.from === 'tend'">${ACC.logo('h-10 w-10 shrink-0 rounded-full')}</template>
                    <template x-if="m.from === 'me'"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal-700 font-medium text-white">${box.letter}</span></template>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-baseline justify-between gap-3">
                        <div class="truncate"><span class="font-bold text-slate-900" x-text="m.from === 'tend' ? '${ACC.app}' : '${box.name.replace(/'/g, "\\'")}'"></span> <span class="text-xs text-slate-500" x-text="m.from === 'tend' ? '<notifications@tend.example>' : '<${box.address}>'"></span></div>
                        <span class="shrink-0 text-xs text-slate-500" x-text="m.date"></span>
                      </div>
                      <div class="text-xs text-slate-500" x-text="m.from === 'tend' ? 'to me' : 'to ' + m.to"></div>
                      <template x-if="m.from === 'tend'">${_htmlEmailHtml(who)}</template>
                      <template x-if="m.from === 'me'">${_sentBodyHtml()}</template>
                      <div class="mt-6 flex items-center gap-2">
                        <span class="inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-2 text-slate-600">${_icon(ICON.reply, 'h-4 w-4')}Reply</span>
                        <span class="inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-2 text-slate-600">${_icon(ICON.forward, 'h-4 w-4')}Forward</span>
                        <template x-if="m.from === 'tend'"><span class="acc-note-mark" data-note="${NOTE.noReply}">◇</span></template>
                      </div>
                    </div>
                  </div>
                </div>
              </div>`
  }

  // Tend's email body, as an HTML email: letterhead, greeting, the notice, a
  // button to the response page, sign-off and the small print. Reads `m`.
  function _htmlEmailHtml(who) {
    const box = ACC.emailMailbox(who)
    return `
                      <div class="mt-5 max-w-[620px] overflow-hidden rounded border border-slate-200 bg-white text-[15px] leading-relaxed text-slate-800">
                        <div class="flex items-center gap-2 border-b-4 border-[#4338ca] px-7 py-4">${ACC.logo('h-7 w-7 rounded-md')}<span class="text-lg font-semibold tracking-tight text-slate-900">${ACC.app}</span><span class="ml-auto text-xs text-slate-400">Compliance audits for aged care</span></div>
                        <div class="space-y-3 px-7 py-6">
                          <p x-text="m.greeting + ','"></p>
                          <template x-for="(p, i) in m.paras" :key="'p' + i"><p x-text="p"></p></template>
                          <template x-if="m.list"><ol class="list-decimal space-y-1 pl-6"><template x-for="(item, i) in m.list" :key="'l' + i"><li x-text="item"></li></template></ol></template>
                          <template x-if="m.details">
                            <table class="w-full border-collapse text-sm"><tbody>
                              <template x-for="(d, i) in m.details" :key="'d' + i"><tr class="border border-slate-200"><td class="w-40 bg-slate-50 px-3 py-1.5 font-medium text-slate-600" x-text="d[0]"></td><td class="px-3 py-1.5 text-slate-900" x-text="d[1]"></td></tr></template>
                            </tbody></table>
                          </template>
                          <template x-if="m.quote">
                            <div class="rounded border border-slate-200 bg-slate-50 p-4 text-sm">
                              <div class="text-slate-500">To: <span class="text-slate-800" x-text="m.quote.to"></span> · Subject: <span class="text-slate-800" x-text="m.quote.subject"></span></div>
                              <div class="mt-2 space-y-1.5 border-l-2 border-slate-300 pl-3 text-slate-700"><template x-for="(line, k) in m.quote.lines" :key="'q' + k"><p x-text="line"></p></template></div>
                            </div>
                          </template>
                          <template x-if="m.button">
                            <div class="flex items-center gap-2 py-2">
                              <button class="rounded-md bg-[#4338ca] px-6 py-3 text-[15px] font-semibold text-white hover:bg-[#3730a3]" @click="m.button.form ? openForm('${who}', m.button.form) : followSecureLink('${who}', m.button.closer)" x-text="m.button.label"></button>
                              <template x-if="m.button.form"><span class="acc-note-mark" data-note="${NOTE.respond}">◇</span></template>
                            </div>
                          </template>
                          <template x-for="(p, i) in m.after || []" :key="'a' + i"><p x-text="p"></p></template>
                          <p class="pt-2"><template x-for="(line, i) in m.signOff" :key="'s' + i"><span class="block" x-text="line"></span></template></p>
                        </div>
                        <div class="space-y-1 bg-slate-50 px-7 py-4 text-xs leading-relaxed text-slate-500">
                          <p>${box.footer}</p>
                          <p>${ACC.app} · Compliance audits for aged care · <span class="underline">Privacy</span> · <span class="underline">Help</span> ${who === 'client' ? '' : `<span class="acc-note-mark" data-note="${NOTE.names}">◇</span>`}</p>
                        </div>
                      </div>`
  }

  const _sentBodyHtml = () => `
                      <div class="mt-4 space-y-2">
                        <template x-for="(p, i) in m.paras" :key="'sp' + i"><p x-text="p"></p></template>
                        <div class="mt-3 flex w-fit items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"><span class="rounded bg-rose-600 px-1 py-0.5 text-[9px] font-semibold text-white">PDF</span><span x-text="m.attach"></span></div>
                      </div>`

  // The provider's new message to Tend's document address, docked like a
  // compose window until the scripted day sends it.
  function _composeHtml(who) {
    if (who !== 'provider') return ''
    return `
        <template x-for="d in [v.email.provider.draft].filter(Boolean)" :key="d.id">
          <div class="absolute bottom-0 right-6 w-[460px] overflow-hidden rounded-t-xl bg-white shadow-2xl ring-1 ring-slate-300">
            <div class="flex items-center justify-between bg-[#f2f6fc] px-4 py-2.5 text-sm font-medium text-slate-800">New message <span class="flex items-center gap-2"><span class="acc-note-mark" data-note="${NOTE.intake}">◇</span>${_icon(ICON.close, 'h-4 w-4 text-slate-500')}</span></div>
            <div class="border-b border-slate-100 px-4 py-1.5 text-sm"><span class="text-slate-500">To</span> <span class="ml-1 rounded-full bg-slate-100 px-2 py-0.5" x-text="d.to"></span></div>
            <div class="border-b border-slate-100 px-4 py-1.5 text-sm" x-text="d.subject"></div>
            <div class="space-y-1.5 px-4 py-3 text-sm"><template x-for="(p, i) in d.paras" :key="'cp' + i"><p x-text="p"></p></template></div>
            <div class="mx-4 mb-3 flex w-fit items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm"><span class="rounded bg-rose-600 px-1 py-0.5 text-[9px] font-semibold text-white">PDF</span><span x-text="d.attach"></span></div>
            <div class="flex items-center gap-3 px-4 pb-3"><button class="rounded-full bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500" @click="jumpTo(d.next)">Send</button><span class="text-xs text-slate-500">Your next step in the scripted day</span></div>
          </div>
        </template>`
  }
})()
