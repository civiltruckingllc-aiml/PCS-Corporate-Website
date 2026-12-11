const conversationalCalls = {
  "dispute": [
    "Customer: Hi. I've called twice already. There's a charge on my card I don't recognize, and it's still there.",
    "Agent: Oh, okay. I can see why you'd call back. We'll get that money back to you tomorrow.",
    "Customer: Tomorrow for sure? The last person said it was still being reviewed.",
    "Agent: You're right to ask. I spoke too soon. Give me a second to check where the dispute stands.",
    "Customer: Okay. I just want to know what to look for.",
    "Agent: Of course. I'll check now, then show you where the next update will appear."
  ],
  "deposit": [
    "Customer: Hey, I deposited a check yesterday and it still says pending. I was counting on it for a bill today.",
    "Agent: Got it. Let's pull up the deposit and check what the notice says about when the money will be available.",
    "Customer: Is that something I can see in the app?",
    "Agent: Yeah. Are you on the account activity screen?",
    "Customer: I am. Oh, I see the deposit.",
    "Agent: That's it. Tap the deposit and look for the availability notice. Let me know what you see, and we can go through it together."
  ]
};

const $ = id => document.getElementById(id);
const recording = $('recording');
const storage = 'bankassist-call-reviews-v1';
const states = new Map();
try {
  const saved = JSON.parse(localStorage.getItem(storage) || '{}');
  for (const id of Object.keys(conversationalCalls)) {
    for (const key of [id + '-conversation']) {
      if (saved[key]) states.set(key, saved[key]);
    }
  }
} catch {}

const coachingExamples = {
  dispute: 'You acknowledged why the customer called back. Check the dispute status before giving a refund date. Try: “Let me check where your dispute stands, then I’ll tell you what I can confirm and where to find the next update.”',
  deposit: 'You gave the customer a concrete way to check the notice. To close the loop, confirm they found it and ask whether they need help understanding what it says about availability.'
};

const criteria = ['Empathy', 'Accuracy', 'Next steps'];
const controls = criteria.map(criterion => {
  const label = document.createElement('label');
  const select = document.createElement('select');
  select.required = true;
  select.add(new Option('Choose score', ''));
  for (let score = 1; score <= 5; score++) select.add(new Option(score, score));
  label.append(criterion, select);
  $('criteria').append(label);
  return select;
});

function audioKey() {
  const id = $('call').value;
  return id + '-conversation';
}

function state() {
  const id = audioKey();
  if (!states.has(id)) states.set(id, { notes: [] });
  return states.get(id);
}

function save() {
  try {
    localStorage.setItem(storage, JSON.stringify(Object.fromEntries(states)));
    return true;
  } catch {
    return false;
  }
}

function timestamp(time) {
  const seconds = Math.floor(time);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function renderNotes(target, notes) {
  target.replaceChildren(...notes.map(({ time, text }) => {
    const line = document.createElement('li');
    const jump = document.createElement('button');
    jump.type = 'button';
    jump.className = 'subtle';
    jump.textContent = timestamp(time);
    jump.setAttribute('aria-label', 'Jump to ' + timestamp(time));
    jump.addEventListener('click', () => { recording.currentTime = time; recording.focus(); });
    line.append(jump, ' ' + text);
    return line;
  }));
}

function updateScore() {
  const complete = controls.every(control => control.value);
  const score = complete
    ? (controls.reduce((sum, control) => sum + Number(control.value), 0) / controls.length).toFixed(1) + ' / 5'
    : '—';
  $('score').textContent = score;
  return score;
}

function renderAgent() {
  const review = state().review;
  $('agent-view').hidden = !review;
  if (!review) return;
  $('agent-score').textContent = criteria.map((item, index) => item + ' ' + review.ratings[index] + '/5').join(' · ');
  $('agent-feedback').textContent = review.feedback;
  renderNotes($('agent-notes'), review.notes);
}

function openCall() {
  const id = $('call').value;
  const review = state().review;
  recording.src = 'audio/' + audioKey() + '.mp3';
  $('example-coaching').textContent = coachingExamples[id];
  $('agent-view').open = false;
  $('call-title').textContent = $('call').selectedOptions[0].text;
  $('transcript').replaceChildren(...conversationalCalls[id].map(turn => {
    const line = document.createElement('li');
    line.textContent = turn;
    return line;
  }));
  $('note').value = '';
  $('feedback').value = review?.feedback || '';
  controls.forEach((control, index) => { control.value = review?.ratings[index] || ''; });
  $('status').textContent = review ? 'Saved review loaded.' : 'Saved reviews stay in this browser.';
  renderNotes($('notes'), state().notes);
  updateScore();
  renderAgent();
}

$('download-review').addEventListener('click', () => {
  const review = state().review;
  if (!review) return;
  const title = $('call').selectedOptions[0].text;
  const report = [
    'BankAssist AI · Fictional call review',
    title,
    '',
    ...criteria.map((criterion, index) => criterion + ': ' + review.ratings[index] + '/5'),
    '',
    'Agent feedback',
    review.feedback,
    '',
    'Timestamped notes',
    ...review.notes.map(note => timestamp(note.time) + ' · ' + note.text)
  ].join('\n');
  const url = URL.createObjectURL(new Blob([report], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'bankassist-' + audioKey() + '-review.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

$('call').addEventListener('change', openCall);
$('criteria').addEventListener('change', updateScore);
$('note-form').addEventListener('submit', event => {
  event.preventDefault();
  const text = $('note').value.trim();
  if (!text) return;
  state().notes.push({time: recording.currentTime, text});
  state().notes.sort((a, b) => a.time - b.time);
  $('note').value = '';
  $('status').textContent = save() ? 'Timestamped note saved.' : 'Note added for this session.';
  renderNotes($('notes'), state().notes);
});
$('grade').addEventListener('submit', event => {
  event.preventDefault();
  const feedback = $('feedback').value.trim();
  if (!feedback) return;
  state().review = { ratings: controls.map(control => Number(control.value)), feedback, notes: [...state().notes] };
  $('status').textContent = save() ? 'Review saved. The agent preview is available below.' : 'Review saved for this session.';
  renderAgent();
  $('agent-view').open = true;
});
openCall();
