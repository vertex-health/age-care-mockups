// Terms a screen can underline (data-term="key"): [term, meaning].
window.ACC = window.ACC || {}

ACC.glossary = {
  run: ['Run', 'One task handed to the agent as an outcome. It plans the steps, works through every client, and stops where a person is needed.'],
  agent: ['Agent', 'The model working through a task on its own. It reads, drafts and chases. It never decides a result.'],
  rules: ['Rules', 'Plain code, with no model, that compares the facts read from a note with the support plan. The same facts always give the same result.'],
  pause: ['Pause', 'A point where the agent stops and waits, because the next step sends something outside the organisation or needs a person\'s judgement.'],
  instruction: ['Standing instruction', 'A rule the compliance auditor writes once. It says what the agent may do without asking each time.'],
  plan: ['Support plan', 'The client\'s My Aged Care support plan: the services, sub-types and providers that are approved.'],
  evidence: ['Evidence', 'The exact words in the note that a fact was read from. A fact with no words behind it is rejected.'],
  pack: ['Evidence pack', 'The finished report for the period: every note, its result, each check\'s reason and the quoted words.'],
}
