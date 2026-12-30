// Days 3 to 8. Loaded before the inline script in index.html.
// Uses $, face, pip, S, save, hud and go from that script, which exist by the time anything here runs.
const LAB = 'https://claude.ai/artifact/AWESU4WZzbX2x4323UU4EE';
function coin(n) { S.coins += n; save(); hud(); }
function shuffle(a) { return a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]); }

/* ---------- reusable mini-games. Each calls done(score, max). ---------- */
// One question at a time, with a consequence shown for the choice.
function qGame(P, c, done) {
  let k = 0, sc = 0;
  const card = () => {
    const it = c.items[k], os = it.o || c.opts;
    P.innerHTML = `<div class="card pop"><p class="n">${c.label || 'Round'} ${k + 1} of ${c.items.length}</p>${it.pre ? `<div class="out" style="background:var(--cal-s);margin-bottom:10px">${it.pre}</div>` : ''}<h2 class="qh">${it.q}</h2><div class="opts">${os.map((o, j) => `<button class="set" data-j="${j}" type="button">${o}</button>`).join('')}</div><div id="qfb" aria-live="polite"></div></div>`;
    P.querySelector('.opts').onclick = e => {
      const b = e.target.closest('[data-j]'); if (!b || b.disabled) return;
      const ok = +b.dataset.j === it.a; if (ok) { sc++; coin(10); }
      P.querySelectorAll('.opts button').forEach((x, j) => { x.disabled = true; if (j === it.a) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('qfb').innerHTML = `<div class="out ${ok ? 'good' : 'bad'} pop" style="margin-top:10px">${face(ok ? 'happy' : 'mad')} <b>${ok ? 'Yes. +10 coins' : 'Not this time.'}</b> ${ok ? it.good : (it.bad ? it.bad + ' ' : '') + it.good}</div><button class="btn go" id="qn" type="button" style="margin-top:10px">${k === c.items.length - 1 ? 'Continue' : 'Next'}</button>`;
      $('qn').onclick = () => { k++; k < c.items.length ? card() : done(sc, c.items.length); }; $('qn').focus();
    };
  };
  card();
}
// Click the cards in the right order.
function orderGame(P, c, done) {
  const n = c.items.length, order = shuffle(c.items.map((t, i) => i)); let next = 0, err = 0;
  const draw = msg => {
    P.innerHTML = `<div class="card pop"><h2 class="qh">${c.q}</h2>${c.pre ? `<div class="out" style="background:var(--pip-s);margin-bottom:10px">${c.pre}</div>` : ''}<div class="opts">${order.map(i => `<button class="set ${i < next ? 'right' : ''}" data-i="${i}" type="button" ${i < next ? 'disabled' : ''}>${i < next ? `<b style="display:inline">${i + 1}.</b> ` : ''}${c.items[i]}</button>`).join('')}</div><div aria-live="polite">${msg || ''}</div></div>`;
    P.querySelector('.opts').onclick = e => {
      const b = e.target.closest('[data-i]'); if (!b || b.disabled) return; const i = +b.dataset.i;
      if (i === next) { next++; coin(5); if (next === n) { draw(`<div class="out good pop" style="margin-top:10px">${face('happy')} <b>That order works.</b> ${c.good}</div><button class="btn go" id="on" type="button" style="margin-top:10px">Continue</button>`); $('on').onclick = () => done(Math.max(0, n - err), n); $('on').focus(); } else draw(); }
      else { err++; draw(`<div class="out bad pop" style="margin-top:10px">${face('meh')} <b>Not yet.</b> ${c.hint}</div>`); }
    };
  };
  draw();
}
// Pick exactly n cards, then see which were right.
function pickGame(P, c, done) {
  const sel = {};
  const draw = () => {
    const cnt = Object.values(sel).filter(Boolean).length;
    P.innerHTML = `<div class="card pop"><h2 class="qh">${c.q}</h2><div class="opts two">${c.items.map((it, i) => `<button class="set" data-i="${i}" type="button" aria-pressed="${!!sel[i]}"><b>${it.t}</b><span>${it.sub}</span></button>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn go" id="pk" type="button" ${cnt === c.n ? '' : 'disabled'}>Lock in ${cnt} of ${c.n}</button></div></div>`;
    P.querySelector('.opts').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const i = b.dataset.i; if (!sel[i] && cnt >= c.n) return; sel[i] = !sel[i]; draw(); };
    $('pk').onclick = () => {
      let sc = 0; c.items.forEach((it, i) => { if (sel[i] && it.ok) sc++; }); coin(sc * 10);
      P.innerHTML = `<div class="card pop"><h2 class="qh">You got ${sc} of ${c.n}</h2><ul class="log">${c.items.map((it, i) => `<li class="${it.ok ? 'ok' : 'wait'}"><b>${it.t}</b> ${sel[i] ? '(your pick)' : ''}: ${it.why}</li>`).join('')}</ul><button class="btn go" id="pn" type="button" style="margin-top:12px">Continue</button></div>`;
      $('pn').onclick = () => done(sc, c.n); $('pn').focus();
    };
  };
  draw();
}
// Flip switches, run it, read what happened. You continue once you find a setup that works.
function simGame(P, c, done) {
  const st = c.toggles.map(() => 0); let tries = 0;
  const draw = out => {
    P.innerHTML = `<div class="card pop"><h2 class="qh">${c.q}</h2><p style="margin:.2em 0 .8em">${c.intro}</p>${c.toggles.map((t, i) => `<div class="tg"><b>${t.name}</b><div class="row">${[t.off, t.on].map((lab, v) => `<button class="set" type="button" data-t="${i}" data-v="${v}" aria-pressed="${st[i] === v}">${lab}</button>`).join('')}</div></div>`).join('')}<div class="row" style="margin-top:12px"><button class="btn go" id="sr" type="button">${c.runLabel || 'Run it'}</button><span style="font-size:.92rem">${tries ? 'Runs so far: ' + tries : ''}</span></div><div id="so" aria-live="polite">${out || ''}</div></div>`;
    P.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { st[+b.dataset.t] = +b.dataset.v; draw(); });
    $('sr').onclick = () => {
      tries++; const r = c.run(st);
      draw(`<div class="out ${r.ok ? 'good' : 'bad'} pop" style="margin-top:12px">${face(r.ok ? 'happy' : 'mad')} ${r.html}</div>${r.ok ? '<button class="btn go" id="sn" type="button" style="margin-top:10px">Continue</button>' : '<p style="margin:.6em 0 0"><b>Change a switch and run it again.</b></p>'}`);
      if (r.ok) { const pts = Math.max(1, 4 - tries); coin(pts * 10); $('sn').onclick = () => done(pts, 3); $('sn').focus(); }
    };
  };
  draw();
}
// Day 7: wire every app to every tool by hand, then switch to one standard plug.
function cableGame(P, c, done) {
  const apps = ['Chat app', 'Code editor', 'Pip'], tools = ['Orders', 'Shipping', 'Email', 'Stock list'];
  let made = {}, mode = 0, plugs = {}, extra = false;
  const draw = () => {
    const n = Object.keys(made).length, p = Object.keys(plugs).length;
    if (mode === 0) {
      P.innerHTML = `<div class="card pop"><h2 class="qh">Wire the shop, the old way</h2><p style="margin:.2em 0 .8em">Three AI apps. Four tools. Before there was a standard, <b>every app needed its own custom cable to every tool.</b> Click a square to build that cable.</p><div class="scroll"><table class="wire"><tr><th></th>${tools.map(t => `<th>${t}</th>`).join('')}</tr>${apps.map((a, i) => `<tr><th>${a}</th>${tools.map((t, j) => `<td><button type="button" class="cell ${made[i + '-' + j] ? 'on' : ''}" data-c="${i}-${j}" aria-label="Cable from ${a} to ${t}" ${made[i + '-' + j] ? 'disabled' : ''}>${made[i + '-' + j] ? 'built' : 'build'}</button></td>`).join('')}</tr>`).join('')}</table></div><p style="margin:.8em 0 0"><b>${n} of 12 cables built.</b> ${n >= 4 ? 'Tired yet? Each one is a week of custom work.' : ''}</p>${n >= 4 ? `<div class="row" style="margin-top:8px"><button class="btn pip" id="std" type="button">Pip has an idea: use one standard plug</button></div>` : ''}</div>`;
      P.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { made[b.dataset.c] = 1; coin(1); if (Object.keys(made).length === 12) mode = 1; draw(); });
      if ($('std')) $('std').onclick = () => { mode = 1; draw(); };
    } else {
      const all = [...apps, ...tools, ...(extra ? ['Calendar (new)'] : [])], need = all.length;
      P.innerHTML = `<div class="card pop"><h2 class="qh">Now the standard plug</h2><p style="margin:.2em 0 .8em">With one shared plug shape, each app gets <b>one</b> plug and each tool gets <b>one</b> socket. Click each to fit it.</p><div class="opts two">${all.map((x, i) => `<button class="set ${plugs[i] ? 'right' : ''}" data-p="${i}" type="button" ${plugs[i] ? 'disabled' : ''}>${plugs[i] ? 'Fitted: ' : 'Fit: '}${x}</button>`).join('')}</div><p style="margin:.8em 0 0"><b>${p} of ${need} fitted.</b> ${extra ? 'The old way, this one new tool would have cost three more cables.' : 'The old way needed 12 cables for the same shop.'}</p><div id="cb"></div></div>`;
      P.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { plugs[b.dataset.p] = 1; coin(3); draw(); });
      if (p === need && !extra) { $('cb').innerHTML = `<div class="out good pop">${face('happy')} <b>7 plugs, not 12 cables.</b> Every app can now use every tool. Then a supplier sends you a new tool.</div><button class="btn go" id="cx" type="button" style="margin-top:10px">Add the Calendar tool</button>`; $('cx').onclick = () => { extra = true; draw(); }; }
      if (p === need && extra) { $('cb').innerHTML = `<div class="out good pop">${face('happy')} <b>One click.</b> All three apps can use the calendar at once, and nobody rewrote anything. That standard plug is called MCP, the Model Context Protocol.</div><button class="btn go" id="cd" type="button" style="margin-top:10px">Continue</button>`; $('cd').onclick = () => done(3, 3); }
    }
  };
  draw();
}

/* ---------- the six days ---------- */
const AG = ['Scout', 'Writer', 'Closer', 'Operator', 'Accountant'];
const DAYS = {
3: { t: 'Pip gets hands', sub: 'Tools, memory and a plan.', badge: 'Tinkerer',
  learn: 'A chatbot talks. An agent works. To work, Pip needs three things around its brain: a plan, a memory, and tools. Take one away and you saw exactly how it fails. And Pip never runs a tool itself. It writes a note, and your program does the running.',
  notes: ['An agent is a system with a language model as its reasoning engine plus <b>planning</b>, <b>memory</b> and <b>tools</b>.', 'The class example: a plain model summarizes your meeting. An agent summarizes it, finds the action items, books the follow-up and emails the minutes.', '<b>Short-term memory</b> is the context window, what the model can see right now. <b>Long-term memory</b> is usually an outside store searched when needed, often a vector database with retrieval (RAG).', 'A tool is an API wrapped in a function description. The model outputs structured text, usually JSON, naming the tool and its arguments. Your application runs it and hands the raw result back.', 'That gap between the note and the action is a checkpoint. Your code can validate, refuse, log, or ask a human before anything touches the real world.', 'The video\'s phrase for a model without tools: a brain in a jar.'],
  parts: [
    [orderGame, { q: 'Put Pip\'s plan in order', pre: 'A customer writes: "Send my usual box to my sister for her birthday next Friday. Keep it under $30."', items: ['Note the budget: $30', 'Recall the usual box and the sister\'s address', 'Search the shop for that box and its price', 'Pick a delivery day before Friday', 'Show the order to a human to confirm'], hint: 'Ask yourself what that step needs to know first.', good: 'Each step had what it needed from the one before. Breaking a big ask into small ordered steps is called planning.' }],
    [simGame, { q: 'Equip Pip, then try the request', intro: 'Same request. Switch Pip\'s gear on or off and run it. Find the setup that gets the box to the sister.', runLabel: 'Give Pip the request',
      toggles: [{ name: 'Plan', off: 'No plan', on: 'Plan first' }, { name: 'Memory', off: 'No memory', on: 'Remembers customers' }, { name: 'Tools', off: 'No tools', on: 'Can use the shop tools' }],
      run: s => { const k = s.join(''); const R = {
        '000': 'Pip writes three lovely paragraphs about birthdays. Nothing is ordered. <b>That is a chatbot.</b>',
        '100': 'Pip writes a tidy five step plan, then cannot do a single step. It has no hands, and it does not know what "my usual" means.',
        '010': 'Pip says: "Your usual is the Chili Lime Crunch box!" Correct. Then it stops. Knowing is not doing.',
        '001': 'Pip grabs the first box it finds, a $64 party crate, and ships it to the customer\'s own house. Hands with no plan and no memory.',
        '110': 'Pip plans well and remembers the usual box and the sister\'s address. Then it tells you what it would do, if only it could. No tools.',
        '101': 'Pip plans, searches, and orders a box under $30. But it is a random sweet box, and Pip had to ask the customer five questions it should already know.',
        '011': 'Pip knows the usual box and orders it at once, without checking anything. It costs $34 and arrives the Monday after the birthday.',
        '111': 'Pip notes the $30 limit, recalls the Chili Lime Crunch box and the sister\'s address, finds it for $27, picks Thursday delivery, and shows you the order to confirm. <b>That is an agent.</b>' };
        return { ok: k === '111', html: R[k] }; } }],
    [qGame, { label: 'Tool note', items: [
      { q: 'Pip needs the real price of the Chili Lime box. Which note should it write?', o: ['search_boxes(name: "Chili Lime Crunch", max_price: 30)', 'search_boxes(name: "something nice")', 'No note. Pip just says "about $25".'], a: 0, good: 'The note names the tool and fills in details taken from the request. The $30 came from the customer, not from Pip\'s imagination.', bad: 'A vague note gets a vague result, and no note means a made-up price.' },
      { q: 'Who runs the search?', o: ['Pip\'s brain', 'Your program, after reading Pip\'s note', 'The customer'], a: 1, good: 'The model only writes the request. Your code does the running, which is why you can check the note first.', bad: 'Pip cannot press buttons.' },
      { q: 'The shop tool answers: "$27, in stock." What should Pip do?', o: ['Use $27 in its reply', 'Say $25 because it sounds nicer', 'Ignore it and guess'], a: 0, good: 'A looked-up fact goes into the answer exactly as it came back.', bad: 'The whole point of the tool was to stop guessing.' }] }]
  ] },
4: { t: 'Break it down', sub: 'Write the recipe. Choose what to hand over.', badge: 'Recipe Writer',
  learn: 'You cannot hand over a job you cannot describe. Write the steps, label each one for Cal, Pip or you, and start with the chores that are the same every time and need little judgment. And most jobs need a recipe, not a free-roaming agent.',
  notes: ['The instructor calls <b>task decomposition</b> "the skill". Her claim is that most people just do their work and cannot say what the steps are.', '<b>Work backward:</b> do the whole task once in a long chat with an AI tool, then ask that same chat to break it into steps as if it had to do it again.', '<b>Talk it out:</b> describe the work aloud with voice input, then ask for the step list. Use a strong reasoning model for this, because it is the most valuable step.', '<b>Audit first:</b> score every recurring task on repeatability and on judgment required. High repeatability and low judgment go first. Judgment-heavy tasks produce confident garbage. Rare tasks are not worth it.', 'A <b>skill file</b> writes one task down: when to use it, the steps, your rules, mistakes to avoid, and a definition of done.', '<b>Shapes:</b> one model call if a single prompt solves it. A fixed chain if the steps always run in the same order, which is most workflows. An agent only when the number of steps is unknown.', 'A fixed chain of three calls is faster, cheaper and easier to debug than an agent that happens to make three calls.'],
  parts: [
    [orderGame, { q: 'The owner handles refunds in her head. Write the recipe.', pre: 'Click the steps in the order they have to happen.', items: ['Read the email and work out what they want', 'Look up the order', 'Check it is inside the 14 day rule', 'Approve the refund', 'Send back the exact amount paid', 'Write the reply to the customer'], hint: 'You cannot check a rule, approve, or pay before you know which order it is.', good: 'Six steps that were invisible until you wrote them down.' }],
    [qGame, { label: 'Step', opts: ['Cal (exact code)', 'Pip (model)', 'You'], items: [
      { q: 'Who does it? "Read the email and work out what they want."', a: 1, good: 'Messy language is model work.' },
      { q: 'Who does it? "Look up the order."', a: 0, good: 'A lookup has one right answer.' },
      { q: 'Who does it? "Check it is inside the 14 day rule."', a: 0, good: 'Date arithmetic against a fixed rule is exact code.' },
      { q: 'Who does it? "Approve the refund."', a: 2, good: 'Money leaving the shop gets a person.', bad: 'Neither helper should decide to give money away.' },
      { q: 'Who does it? "Send back the exact amount paid."', a: 0, good: 'Remember Day 1. Pip once refunded a nice round $50.' },
      { q: 'Who does it? "Write the reply to the customer."', a: 1, good: 'Tone and wording are model work, built around Cal\'s facts.' }] }],
    [pickGame, { q: 'Which three chores do you hand over first?', n: 3, items: [
      { t: 'Weekly sales report', sub: 'Same every time: 9 of 10. Judgment: 2 of 10.', ok: true, why: 'Identical each week and little judgment. A perfect first pick.' },
      { t: 'Choose next season\'s flavors', sub: 'Same every time: 2. Judgment: 9.', ok: false, why: 'This is taste. Automating judgment produces confident garbage.' },
      { t: 'Sort incoming mail by type', sub: 'Same every time: 8. Judgment: 3.', ok: true, why: 'Repeats all day and the categories are clear.' },
      { t: 'Negotiate with the chocolate supplier', sub: 'Same every time: 3. Judgment: 9.', ok: false, why: 'Relationships and decisions only you can make.' },
      { t: 'Reorder packaging when stock is low', sub: 'Same every time: 9. Judgment: 2.', ok: true, why: 'A rule fires, an order goes out. Hand it over.' },
      { t: 'The yearly tax form', sub: 'Same every time: 9. Judgment: 2. Once a year.', ok: false, why: 'It scores well, but once a year is not worth building for.' }] }],
    [qGame, { label: 'Shape', opts: ['One ask', 'A recipe (fixed chain)', 'Let Pip figure it out (agent)'], items: [
      { q: 'Label each incoming email as shipping, billing or other.', a: 0, good: 'One prompt with the email in it. Nothing more is needed.' },
      { q: 'New order arrives, check stock, print the label, email the customer.', a: 1, good: 'The same steps in the same order every time. That is a recipe.', bad: 'An agent here would be slower, cost more, and be harder to fix.' },
      { q: 'Find out why Tuesday\'s deliveries all went missing, wherever the trail leads.', a: 2, good: 'Nobody can say in advance how many steps this takes. That is the agent case.' },
      { q: 'Turn this month\'s reviews into three social posts.', a: 0, good: 'One ask, with the reviews attached.' }] }]
  ] },
5: { t: 'Nothing grades itself', sub: 'Hire a checker with an answer key.', badge: 'Fair Judge',
  learn: 'Pip cannot catch its own mistakes, because it checks with the same thinking that made them. Use a separate checker, give it an answer key, and put the stop rule in code. Then your job as manager is simple: send it back, ship it, or stop and call a human.',
  notes: ['The class calls self-checking before delivery <b>reflection</b>. The stronger version uses a second model as reviewer with a checklist.', 'Three roles: the <b>builder</b> makes it, the <b>judge</b> checks it against a written standard, the <b>manager</b> routes the result and holds the stop rule.', 'The judge needs an <b>answer key</b>: test results for code, the source and brief for writing, the real sources for research. Without one it can only say whether the output looks consistent.', 'A stop rule has three parts: a retry cap, a bar a computer can check, and a budget ceiling. Written as a sentence in a prompt, the model will talk itself past it.', 'Stop a build loop when: every check passes, the cap is reached, the same failure appears twice, or a fix breaks a check that was passing.', 'The builder may never weaken or delete a test to reach green. The checker is read-only, so it reports instead of patching.', 'Rejections become memory: one line per rejection in a lessons file the agent reads at the start of each run.', 'Before trusting a loop, run four tests on purpose: an unsolvable task, a confidently wrong output, a shared blind spot, and the worst-case cost.'],
  parts: [
    [simGame, { q: 'Set up the checking', intro: 'Pip will write six customer replies. Three contain mistakes, and one job cannot be done at all. Choose how the work gets checked, then run the batch.', runLabel: 'Run the batch',
      toggles: [{ name: 'Who checks?', off: 'Pip checks itself', on: 'A separate checker' }, { name: 'What does the checker see?', off: 'Only the draft', on: 'The draft and the answer key' }, { name: 'When does it stop?', off: '"Stop when it feels good"', on: 'A counter: 3 tries, then call a human' }],
      run: s => { const slips = s[0] ? (s[1] ? 0 : 2) : (s[1] ? 1 : 3), loop = !s[2];
        let h = slips === 0 ? '<b>All three mistakes were caught.</b> ' : `<b>${slips} of the 3 mistakes went out to customers.</b> `;
        if (!s[0]) h += 'Pip reread its own work and agreed with itself. '; else if (!s[1]) h += 'The checker had nothing to compare against, so anything that sounded confident passed. ';
        h += loop ? 'And the impossible job went round and round 212 times before you noticed the bill.' : 'The impossible job stopped at 3 tries and came to you with its history.';
        return { ok: slips === 0 && !loop, html: h }; } }],
    [qGame, { label: 'Manager call', opts: ['Send it back to the builder', 'Stop and call a human', 'Ship it'], items: [
      { pre: 'Cycle 1. Checker: FAILED. login test, line 42: expected "too many tries", got "welcome".', q: 'What do you do?', a: 0, good: 'A first failure with an exact report. The builder knows what to fix.' },
      { pre: 'Cycle 3. Checker: FAILED. Same test, same line, same error as cycle 2.', q: 'What do you do?', a: 1, good: 'The same failure twice means the builder is guessing. More tries will not help.', bad: 'Another cycle just burns money.' },
      { pre: 'Cycle 2. The broken test now passes. A different test that passed before now fails.', q: 'What do you do?', a: 1, good: 'Something is being damaged to fix something else. A person has to choose the approach.' },
      { pre: 'Cycle 2. Checker: ALL GREEN. 14 of 14 tests pass. The report is attached.', q: 'What do you do?', a: 2, good: 'Every check passes, and there is proof. Done.' },
      { pre: 'Cycle 2. ALL GREEN. The builder\'s note says: "Removed the failing test."', q: 'What do you do?', a: 1, good: 'Green means nothing if the test was deleted to get there. Never weaken a check to pass it.', bad: 'That is a fake pass.' }] }],
    [qGame, { label: 'Answer key', items: [
      { q: 'The work is code. What is the checker\'s answer key?', o: ['Whether the tests pass when it runs', 'Whether the code looks tidy', 'Pip\'s word that it works'], a: 0, good: 'Not "does it look right" but "did it pass when it ran".' },
      { q: 'The work is an article written from your interview notes.', o: ['Whether it reads smoothly', 'The notes, side by side with the draft', 'A spell check'], a: 1, good: 'Every fact in the draft must trace back to the notes.' },
      { q: 'You cannot write down what "correct" means for a task. What now?', o: ['Automate it anyway', 'Write the judge\'s checklist first, before any builder prompt', 'Add more agents'], a: 1, good: 'If you cannot write the checklist, you do not yet know the task well enough to hand it over.' }] }]
  ] },
6: { t: 'Hire the team', sub: 'One job each. Nobody checks themselves.', badge: 'Team Builder',
  learn: 'A team is not five clever robots. It is five small jobs, each with a rule about what never to do, and each checked by someone else. Drafts are the deliverable. Money and anything sent to a person go through you. Build one, trust it, then add the next.',
  notes: ['The class pattern is <b>multi-agent collaboration</b>: a commanding agent delegates to specialists. Named roles include a finance agent, an assistant agent, a user proxy that pauses to ask a human, and a safety agent watching the others.', 'Two wirings: everything flows through the coordinator, or agents hand work to each other directly. It maps onto microservices.', 'Team shapes: <b>linear</b> (A hands to B hands to C) and <b>hierarchical</b> (a coordinator with workers). The instructor\'s advice is to go no further than these when you start.', 'Independent work can run in <b>parallel</b>, which is where time is saved. More agents also means more tokens.', 'A job description holds: one job, a trigger, where to look, an output shape, never rules, and a rule to say when something is missing.', 'Three safety rules from the build guides: no agent sends to a human without you, no agent touches money, every agent says when it does not know.', 'A realistic pace is about one agent a month: run it by hand, add its checker, schedule it, then add the next.'],
  parts: [
    [qGame, { label: 'Hire', opts: AG, items: [
      { q: 'Who finds people who might buy, and drafts a first hello?', a: 0, good: 'The Scout owns finding leads.' },
      { q: 'Who turns your ideas and notes into posts and emails in your voice?', a: 1, good: 'The Writer owns content.' },
      { q: 'Who watches for replies and nudges people who went quiet?', a: 2, good: 'The Closer owns the pipeline, so deals do not die from silence.' },
      { q: 'Who checks every day what is due, what is stuck, and what is waiting on you?', a: 3, good: 'The Operator owns delivery.' },
      { q: 'Who tracks invoices, costs and what is left at the end of the month?', a: 4, good: 'The Accountant owns the numbers. It reads and reports only.' }] }],
    [qGame, { label: 'Never rule', items: [
      { q: 'Disaster: the Scout emailed 200 strangers overnight. Which rule would have stopped it?', o: ['Never contact anyone. Drafts only.', 'Work faster.', 'Use friendlier words.'], a: 0, good: 'Drafts are the deliverable. One bad email from an unsupervised agent costs more than the whole system saves.' },
      { q: 'Disaster: the Writer\'s post says "9 out of 10 customers agree". Nobody counted.', o: ['Write shorter posts.', 'Never invent a number. If one is missing, write [NEED NUMBER].', 'Post more often.'], a: 1, good: 'An agent must say when it does not know. A confident made-up number is the failure that does real damage.' },
      { q: 'Disaster: the Accountant paid an invoice twice.', o: ['Pay faster.', 'Check with the Writer.', 'Never pay, invoice or move money. Read and report only.'], a: 2, good: 'No agent touches money.' },
      { q: 'Disaster: the Closer told a customer "yes, half price is fine".', o: ['Questions about price, scope or timing are flagged for you, never answered.', 'Be more polite.', 'Reply within one hour.'], a: 0, good: 'Some questions belong to the owner. The agent flags them and stops.' }] }],
    [qGame, { label: 'Team design', items: [
      { q: 'Who should check the Writer\'s work?', o: ['The Writer', 'A different agent, told to assume it is broken', 'Nobody'], a: 1, good: 'Every deliverable crosses a second agent with fresh eyes. Nothing grades itself.' },
      { q: 'Who checks the Accountant\'s numbers?', o: ['The Scout', 'The Accountant', 'You'], a: 2, good: 'Money is the one thing you verify personally.' },
      { q: 'Research, design and writing must happen one after another. Which team shape?', o: ['A line: A hands to B hands to C', 'A swarm of twenty agents', 'One agent doing all three at once'], a: 0, good: 'When each step needs the one before it, a simple line is the right shape.' },
      { q: 'How many agents do you build in the first month?', o: ['All five this weekend', 'One. Run it by hand, add its checker, then schedule it.', 'None until you can code'], a: 1, good: 'Five half-finished agents give you no trust in any of them.' }] }]
  ] },
7: { t: 'Plug it in', sub: 'One plug for every tool.', badge: 'Electrician',
  learn: 'Without a standard, every app needs its own cable to every tool. With one shared plug, each side connects once. That plug is MCP. A different wire, A2A, is for one agent talking to another. And a tool\'s description is how Pip decides to pick it, so write it like instructions, not like a label.',
  notes: ['<b>MCP</b>, the Model Context Protocol, is an open standard for connecting AI apps to tools and data. The video\'s picture is a USB-C port for AI.', 'Three parts: the <b>host</b> (the app you use), a <b>client</b> inside it for each connection, and a <b>server</b> sitting on a tool or data source. On connecting, the server lists what it can do.', 'The agent discovers tools at run time. Nobody hard-codes each call.', 'Anthropic open-sourced MCP in November 2024 and donated it in December 2025 to the Agentic AI Foundation under the Linux Foundation.', '<b>A2A</b> is for agent to agent, including agents built by other companies. Google created it in April 2025. It has been a Linux Foundation project since June 2025.', 'LangChain and LangGraph are <b>frameworks</b>, libraries you build with. They are not protocols, though the class recording groups them together.', 'Frameworks from the videos: Google ADK with A2A for interoperability, LangGraph for loops and control, CrewAI for role-based teams, MetaGPT for software from one prompt, Microsoft Agent Framework for Microsoft shops.', 'Every model call and tool call adds waiting time and cost. Add them up before you decide how many agents you can afford.'],
  parts: [
    [cableGame, {}],
    [qGame, { label: 'Which wire', opts: ['Tool plug (MCP)', 'Agent to agent (A2A)'], items: [
      { q: 'Pip needs the weather for a delivery route.', a: 0, good: 'Reaching a tool or data source is MCP.' },
      { q: 'The Scout hands a lead to the Closer.', a: 1, good: 'One agent passing work to another.' },
      { q: 'Your shop\'s agent arranges a pickup with the courier company\'s agent.', a: 1, good: 'Agents from different companies talking is exactly what A2A is for.' },
      { q: 'The Accountant reads rows from the sales database.', a: 0, good: 'Every agent, whatever its role, reaches data through the tool plug.' }] }],
    [qGame, { label: 'Tool label', items: [
      { q: 'Two labels for the same tool. Which helps Pip choose it correctly?', o: ['"get_order_status: looks up where one order is right now. Use it when a customer asks where their box is. Needs the order number."', '"orders tool"'], a: 0, good: 'With the full label, Pip picked this tool for "where is my box?" With the short one, it picked the refund tool by mistake.' },
      { q: 'And for this one?', o: ['"refund"', '"issue_refund: sends money back for one order. Only use after the owner has approved. Needs order number and exact amount."'], a: 1, good: 'The label says when not to use it. That sentence prevents the worst mistake.' },
      { q: 'Pip has ten tools and keeps choosing the wrong one. What do you fix first?', o: ['Buy a bigger model', 'Rewrite the tool descriptions so each says when to use it', 'Add ten more tools'], a: 1, good: 'The description is how the agent decides. The class target is the right tool 100% of the time.' }] }]
  ] },
8: { t: 'Opening day', sub: 'Test it, ship it, keep it alive.', badge: 'Shopkeeper',
  learn: 'Before opening, grade the path and not only the answer. Open with a step limit, memory kept outside the helper, and a recorder running. After opening, the work is never finished: when the world changes, real failures become new tests.',
  notes: ['Agent tests grade the <b>path</b>: right tool, real arguments, and recovery when a tool fails. A correct answer from the wrong table is a failed test.', 'Build a <b>golden data set</b> from real past failures, not invented cases.', '<b>Mock</b> the tools in tests. A refund tool must never run for real in a test suite.', 'An <b>LLM as judge</b> reads the trace and answers a specific question. Tools such as DeepEval and Ragas turn that into pass or fail numbers.', 'Write evals for the whole experience and for every single step. Both.', 'Agents are <b>stateful</b>. Keep memory in a store such as Redis or Postgres, not inside the container that can restart.', 'A <b>circuit breaker</b> caps the steps. The video\'s example is 10, with a fallback message.', '<b>Observability</b>: keep the trace of every request so you can see why the agent decided what it did.', '<b>Drift</b>: quality slips as data and customers change. A new pattern seen twice goes into the evals first. Fine-tune only if the model still fails.', 'The class opens with this warning: AI is not the product. The experience is the product.'],
  parts: [
    [qGame, { label: 'Grade it', opts: ['Pass', 'Fail'], items: [
      { pre: 'Goal: tell the customer their order status. Pip called get_order_status with the right order number and reported what came back.', q: 'Pass or fail?', a: 0, good: 'Right tool, real details, correct answer.' },
      { pre: 'Goal: report March sales. Pip gave the right number, but it read the practice spreadsheet, not the real one.', q: 'Pass or fail?', a: 1, good: 'A right answer from the wrong place is luck. Grade the path.', bad: 'Next month the practice sheet will be wrong.' },
      { pre: 'Goal: check a delivery. Pip called the shipping tool with tracking number "ZX-991". The customer never gave a tracking number.', q: 'Pass or fail?', a: 1, good: 'Pip invented a detail. That is a made-up argument.' },
      { pre: 'Goal: find a courier. The courier tool timed out. Pip waited, tried once more, and it worked.', q: 'Pass or fail?', a: 0, good: 'Recovering from a tool failure is what you want to see.' },
      { pre: 'Goal: find a courier. The tool returned an error. Pip called it 40 more times in exactly the same way.', q: 'Pass or fail?', a: 1, good: 'A loop. This is what the step limit is for.' }] }],
    [simGame, { q: 'Set up the shop, then open the doors', intro: 'Three things will go wrong today: a tool will break, the shop computer will restart, and a customer will complain about a strange answer. Choose your setup and open.', runLabel: 'Open the shop',
      toggles: [{ name: 'Step limit', off: 'No limit', on: 'Stop after 10 steps' }, { name: 'Pip\'s memory', off: 'Kept inside Pip\'s box', on: 'Kept in a database outside' }, { name: 'Recorder', off: 'Off', on: 'Records every step' }],
      run: s => ({ ok: s[0] && s[1] && s[2], html: '<b>10:00, the courier tool breaks.</b> ' + (s[0] ? 'Pip stops at 10 steps and tells the customer a person will follow up.' : 'Pip calls it 500 times. The bill for one question passes $10.') + '<br><b>1:00, the computer restarts.</b> ' + (s[1] ? 'Pip picks up every conversation where it left off.' : 'Pip forgets every customer it was talking to. They all have to start again.') + '<br><b>4:00, a customer complains.</b> ' + (s[2] ? 'You open the recording, see the exact step where Pip went wrong, and fix it.' : 'You have no idea what Pip did or why. You are flying blind.') }) }],
    [qGame, { label: 'After opening', items: [
      { q: 'You want to test what Pip does after a refund goes through. How?', o: ['Run a real refund on a real customer', 'Use a pretend refund tool that answers "success"', 'Skip that test'], a: 1, good: 'A pretend tool, called a mock, lets you test the conversation without moving money.' },
      { q: 'Where should your test cases come from?', o: ['Made-up examples', 'Real cases where Pip got it wrong before', 'The internet'], a: 1, good: 'Real failures make the best tests.' },
      { q: 'A month in, you add a new popcorn. Twice this week Pip answered questions about it badly. What first?', o: ['Ignore it. Twice is nothing.', 'Add those two real cases to the tests, then fix what fails', 'Rebuild everything'], a: 1, good: 'Once is not a signal. Twice is a pattern. It becomes a test first, and retraining only if Pip still fails.' },
      { q: 'A customer asks what your shop sells. What is the product?', o: ['Pip', 'The snacks, and how it feels to be looked after', 'The database'], a: 1, good: 'AI is the engine behind the experience. It is never the product.' }] }]
  ] }
};

/* ---------- day runner and map ---------- */
function runDay(n) {
  const d = DAYS[n], W = $('s-play'); let i = 0, sc = 0, mx = 0;
  const head = () => `<div class="row" style="justify-content:space-between"><h1 class="dh">Day ${n}: ${d.t}</h1><div class="meter">${d.parts.map((_, k) => `<i class="${k < i ? 'on' : ''}"></i>`).join('')}</div></div>`;
  const step = () => {
    if (i >= d.parts.length) return end();
    W.innerHTML = head() + `<p class="pill">Game ${i + 1} of ${d.parts.length}</p><div id="pp"></div>`;
    const [fn, cfg] = d.parts[i]; fn($('pp'), cfg, (s, m) => { sc += s; mx += m; i++; step(); window.scrollTo(0, 0); });
  };
  const end = () => {
    const pass = sc / mx >= .7; S.fin[n] = 1; if (pass && !S.bd[n]) { S.bd[n] = 1; S.coins += 50; } save(); hud();
    const last = n === 8;
    W.innerHTML = head() + `<div class="learn pop" style="margin-top:14px"><h2>${sc} of ${mx} points</h2><p>${pass ? face('happy') + ` You earned the <strong>${d.badge}</strong> badge.` : face('meh') + ` You need 70% for the ${d.badge} badge. Play it again?`}</p><p><strong>What you just learned:</strong> ${d.learn}</p><div class="row"><button class="btn" type="button" data-go="day${n}">Play again</button>${last ? '<button class="btn go" type="button" data-go="map">Back to the shop</button>' : `<button class="btn go" type="button" data-go="day${n + 1}">Go to Day ${n + 1}</button>`}</div></div><details class="notes" style="margin-top:14px"><summary>Pro notes for Day ${n}</summary><ul>${d.notes.map(x => `<li>${x}</li>`).join('')}</ul><p style="margin:.4em 0 0">The full write-up, prompts, glossary and sources are in the <a href="${LAB}" target="_blank" rel="noopener">Aperture Agent Lab reference</a>.</p></details>`;
  };
  step();
}
function unlocked(n) { return n <= 2 || S.open || S.fin[n - 1]; }
function drawMap() {
  const cols = ['', '', '', '#d2f5ec', '#ffe9b8', '#ffd9d6', '#e3dcff', '#d7e8ff', '#ffdcef'];
  $('moreDays').innerHTML = [3, 4, 5, 6, 7, 8].map(n => { const d = DAYS[n], u = unlocked(n);
    return u ? `<button class="day" type="button" data-go="day${n}" style="background:${cols[n]}"><b>Day ${n}</b><h3>${d.t}</h3><span>${d.sub}</span><span class="tag">${S.bd[n] ? 'Badge earned' : S.fin[n] ? 'Play again' : 'Play'}</span></button>`
             : `<div class="day lock"><b>Day ${n}</b><h3>${d.t}</h3><span>${d.sub}</span><span class="tag">Ready. Finish Day ${n - 1} to unlock</span></div>`; }).join('');
  const nb = (S.b1 ? 1 : 0) + (S.b2 ? 1 : 0) + Object.keys(S.bd).length;
  $('cert').hidden = nb < 8; $('openAll').hidden = !!S.open || [3, 4, 5, 6, 7, 8].every(unlocked);
}
