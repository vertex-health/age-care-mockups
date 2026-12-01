# Aged Care Compliance mockups, v1

One clickable page that imagines the audit run by an agent. The agent, and its app, is called **Tend** (a working name): a word for looking after someone. Its mark is an enso, a white brush circle that doesn't quite close, on blue (`shared/enso.png`, made from the source painting `shared/enso-featured.png`). Tend is an app on people's phones: a notification arrives on the home screen, and tapping it opens their one thread with the agent. The auditor can look closer inside the app. A browser is optional for everyone: the same account on a bigger screen, with the same conversation and what Tend is working on beside it. Everything here is a working draft.

Today the app is worked one client at a time: upload, Process, Run audit. Here the agent offers to audit the whole month, works through every client, and comes back to people only when it needs them.

The line the product keeps: **the model reads, the rules decide, a person approves anything sent outside.**

## The three people

| Person | Who they are | What the agent does with them |
|---|---|---|
| **Compliance auditor** | The primary aged care auditor, independent of the provider. Checks that the care recorded matches the care approved, and signs the result. | Runs the audit, tells them what it found, and asks them only when a judgement is needed. |
| **Service provider** | Delivered the care and wrote the notes. One person at Sunrise Home Care. | Holds its questions about their notes and visits, then sends them in one message, answered one tap at a time. |
| **Client** | The person the support plan belongs to. Here Harold, or a family member for him. | Asks whether recorded care happened, and whether he wants his plan reviewed. |

Each person sees only their own side. The client sees nothing about other clients or audit results; the provider sees only what concerns their own notes; the auditor sees everything.

## Open it

Open **`index.html`** in a browser. It needs the internet (styles and fonts load from the web); nothing is installed.

```
README.md    this file
index.html   the whole mockup: three phones, and a browser and an AlayaCare page you can open under them
shared/      what the page is built from
```

## What's on the page

- **Three phones**, side by side, at the same moment: auditor, provider, client.
- **The auditor's app screens.** From the chat, the pinned "October audit" strip opens the audit; from there a client, then a note with its quoted words and six checks. "Look closer" on a message goes straight to the note it is about. A back arrow returns each time.
- **The browser** (closed until you press **Open browser view** in the dark bar). Sign in as any of the three. On the left is the same conversation as on that person's phone, with the same choices to tap. On the right is a workspace:
  - *Compliance auditor:* how far the audit has got, Tend's plan, who it is waiting on and what it found (**Overview**); the clients worth a look, each opening in place to its notes, quoted evidence and checks (**Clients**); and where Tend stopped to ask a person, plus everything that happened (**Activity**).
  - *Service provider:* the questions about their notes, notices, and plans they sent.
  - *Client:* their plan and their October care, in plain words.
- "Look closer" in the browser's conversation brings that note into view in the workspace. Signed in as the auditor, the browser also follows what their phone has open.
- **Tend inside AlayaCare** (closed until you press **Open AlayaCare view** in the dark bar). An **optional** way in, not the primary design: Tend as a tab on a client's record in AlayaCare, the care management platform providers already use. A dark "Whose" switch picks whose AlayaCare it is; the client list beside the content picks Margaret, Harold, Dorothy or Frank. The Tend tab shows that client at the same moment as the phones:
  - *Compliance auditor* (read-only access): the client's progress, who Tend is waiting on, the plan, findings, and every checked note with its quoted words and six checks.
  - *Service provider:* the plan, their own October notes (no results), and anything Tend asked or told them about this client.
  - *Client* (a family portal, Harold only): his plan and October care in plain words, what he was asked, and what was sent for him.
  - **Tend audit**, under **Apps** at the foot of the icon rail, opens Tend's audit-wide page. Tend is a connected third-party service, not part of AlayaCare: the page says so, and the audit and its results live in Tend. The auditor sees Tend's offer (before 09:05), progress and plan steps, who Tend is waiting on, findings by client (click one to open its Tend tab) and signing the evidence pack. The provider sees only "Questions waiting for you". The family portal has no Apps section.
  - Beside it, Tend's conversation about this one client as that person may see it, with the same blue next step as on the phone. AlayaCare's own tabs (Overview, Demographics, Care Management and the rest) are not mocked; the family portal hides the provider-only ones.
- **Email, optional** (closed until you press **Open email view** in the dark bar), for people who won't install anything. A dark strip picks whose computer: auditor, provider or client. Each has a browser with a web mail client (sidebar, message list, open message) holding the same emails as their phone at that moment. Tend's emails are formal notices from a no-reply address ("Dear Harold, … Please confirm …"), never chat. Anything that needs an answer has a button that opens a **Tend response page** in a new browser tab: the details, each question with its answers, and a submit button, which is that person's next step in the scripted day. Confirmations follow by email (audit started, plan review sent, plan received, pack signed). The provider sends Frank's new plan as an ordinary email with the PDF attached. Emails to the auditor and provider name clients by first name and initial, with their client ID.

## The day

Tuesday 3 November 2026, told as one hour so it can be played at a steady clock: something happens every few minutes. People answer within minutes here; in life they would take longer.

| Time | What happens | Whose phone |
|---|---|---|
| 09:01 | Tend says October has closed and offers three things it could do. | Auditor |
| 09:05 | The auditor taps "Audit all of October". Tend replies with its plan and starts on 40 clients. | Auditor |
| 09:10 | Margaret: the service on a handwritten note can't be read. Tend holds the question for the provider until it has read all their notes. | Auditor (an update) |
| 09:14 | Harold: two notes record garden maintenance, which isn't in his plan. Tend asks Harold whether the visits happened. At 09:18 he says yes. | Client |
| 09:22 | Harold asks for a plan review. Tend sends it on his say-so and tells the auditor. | Client |
| 09:26 | Frank: Tend read a date that can't be right and won't guess. It shows the auditor what it saw and asks what it says. | Auditor |
| 09:30 | Frank: the auditor taps what the handwriting says. The rules run again and approve the note. | Auditor |
| 09:36 | Every note is read. Tend sends the provider one message with both its questions: Margaret's unreadable note, and Dorothy's plan, which includes fortnightly occupational therapy but has no October notes. | Provider |
| 09:40 | The provider answers the first: "Domestic Assistance". Margaret's note is approved. | Provider |
| 09:44 | The provider answers the second: no visits happened. It goes in the pack as planned care not delivered. Tend then tells them Harold's two garden visits can't be approved yet. | Provider |
| 09:48 | Frank: the provider sends Tend a new support plan. Only Frank is checked again, and by 09:51 two notes change from Not approved to Approved. | Provider |
| 09:55 | The audit finishes. The auditor signs the evidence pack at 09:58. | Auditor |

## Using it

- **Moment pills** under the title jump to a point in the day and say what is happening. **How to read this** unfolds the legend.
- **Play runs a steady clock:** a scripted minute every second and a half, so the hour takes a minute and a half. The **1×** button beside it switches to 2× or 4×. **Next** and **Prev** step between the moments where something changes.
- **Each phone starts on its home screen.** When the agent has something for that person a notification shows; tap it, or the app, to open the chat. Opening the app doesn't move the clock. During Play, each phone opens by itself a couple of seconds after its notification arrives.
- **Dark means mockup.** The dark bar plays, steps or scrubs through the hour, opens the browser, AlayaCare and email views, the event log and a **Scenario** panel that explains the whole story, and switches design notes on or off. Hover any of its buttons for a hint.
- **Blue is you.** A filled blue choice, button or send arrow is that person's next step in the scripted day; what they have already said is blue too. A next step never invents events, so every phone stays on the same day.
- **Every question can be answered in your own words.** Under the offered answers, "Something else? Type it" opens the message box. Typing isn't part of the scripted hour, so nothing typed is sent.
- **Amber means a person is needed.** A message the agent is waiting on has an amber outline and says "Needs you". In Tend's plan a step is grey before it starts, light green while in progress, amber while it waits on a person, and full green when done; a step never fails. Things the person only needs to know are folded into a quiet line of updates.
- **Design notes** (a small violet ◇) mark what is made up or invented; hover one to see what. Turn them off with **◇ Notes** for a clean product view.
- **Dotted underlines** explain a term on hover.

## What's real, what's invented

- **From the product:** the four results and their colours, the six checks, the wording of each check's reason, the service names, and the browser header. A note's result is decided from its checks in the same order the real status decider uses.
- **Scripted:** four clients (Margaret, Harold, Dorothy, Frank) and the twelve notes shown one by one.
- **Mock:** the other 36 clients, which move by the clock alone, and every count.
- **Modelled on AlayaCare:** the AlayaCare page's layout and colours (navy top bar and icon rail, the client record's tabs, sub-navigation and blue-barred section headers) follow AlayaCare's public product screenshots, redrawn here. The wordmark is text; no logo or images are copied.
- **Invented, not in the product:** the three personas and the phone app with its notifications and in-app screens; browser sign-in for providers and clients; Tend as a connected app inside AlayaCare (a tab on each client and an audit-wide page under Apps), the integration itself, an auditor's read-only access there and a family portal view; an independent auditor's agent asking providers and clients questions; the agent offering options to tap; handing over a whole month as one task; a client confirming care happened, kept as evidence; the client approving a plan review request, and who receives it; noticing a plan service with no notes, and how often a service is planned; a standing instruction that lets the agent ask a provider about an unreadable note; holding a provider's questions and sending them in one message; sending a plan through the chat; a person correcting a fact the model misread; signing the evidence pack; Tend by email, as formal notices from a no-reply address with a link to a response page for each request, and a support plan sent to Tend's document address as an attachment.

## Later

- In-app detail screens for the provider and the client.
- A family member's phone, separate from the client's.
- The provider photographing a note into the app; writing a standing instruction by saying it.
- Lock-screen notifications, voice, a regulator view, and a second run in flight.

## How it's built

One static page, no build step: Tailwind and Alpine from a CDN. Modelled on the DTI mockups.

- `shared/scenario.js` is the day as an event log; `shared/fold.js` turns it into the state at any moment. Everything on the page is a view of that state, so nothing on screen is stored.
- `shared/views/phones.js` is the phones: each event becomes a message on the phones it concerns, plus the home screen and the auditor's in-app screens.
- `shared/views/web.js` is what there is to look at beyond the chat (the audit, a client, a note) and the browser. The auditor's app screens and the browser's workspace read the same model, and the browser's conversation is the phone's own markup.
- `shared/views/alayacare.js` is the optional AlayaCare page: Tend as a tab on a client's record, for each person and client, read from the same state as everything else. `shared/views/alayacare-audit.js` is its Audit page, read from the same audit model as the browser's Overview.
- `shared/views/email.js` is the optional email view's model: each person's notices, sent mail and response pages, folded from the same event log as the phones. `shared/views/email-client.js` draws the web mail client, and `shared/views/tend-respond.js` the Tend response page its buttons open.
- `shared/personal.js` holds the made-up client names. `shared/mock.js` is the 36 mock clients.
- `shared/theme.js` and `shared/status.js` are the look, matched to `apps/web`. `shared/player.js` is the mockup bar; `shared/notes.js` and `shared/glossary.js` are the notes and hover terms.
