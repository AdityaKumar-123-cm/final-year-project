/* =========================================================
   SKILL TESTS SCRIPT
   ========================================================= */

(() => {
  const BANK = {
    'JavaScript': [
      ['Which keyword declares a block-scoped variable that can be reassigned?', ['var', 'let', 'const', 'static'], 1],
      ['What does typeof null return?', ['"null"', '"undefined"', '"object"', '"number"'], 2],
      ['Which method adds an item to the end of an array?', ['push()', 'pop()', 'shift()', 'concat()'], 0],
      ['What is the result of "5" + 3 ?', ['8', '"53"', 'NaN', 'An error'], 1],
      ['What does === check?', ['Value only', 'Type only', 'Value and type', 'Neither'], 2]
    ],
    'Python': [
      ['Which of these is immutable?', ['list', 'dict', 'tuple', 'set'], 2],
      ['What does len([1, 2, [3, 4]]) return?', ['3', '4', '2', 'An error'], 0],
      ['Which keyword defines a function?', ['func', 'def', 'function', 'define'], 1],
      ['What does range(3) produce?', ['1, 2, 3', '0, 1, 2', '0, 1, 2, 3', 'Only 3'], 1],
      ['Which block handles exceptions?', ['try / except', 'catch / throw', 'try / catch', 'handle / error'], 0]
    ],
    'SQL': [
      ['Which clause filters rows before grouping?', ['HAVING', 'WHERE', 'GROUP BY', 'ORDER BY'], 1],
      ['Which join returns only rows that match in both tables?', ['LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'CROSS JOIN'], 2],
      ['Which keyword removes duplicate rows from results?', ['UNIQUE ROWS', 'DISTINCT', 'SINGLE', 'DIFFERENT'], 1],
      ['Which constraint identifies each row uniquely?', ['FOREIGN KEY', 'CHECK', 'PRIMARY KEY', 'DEFAULT'], 2],
      ['Which function counts rows?', ['SUM()', 'COUNT()', 'TOTAL()', 'ROWS()'], 1]
    ],
    'Core CS': [
      ['What is the time complexity of binary search?', ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'], 1],
      ['Which data structure is first in, first out?', ['Stack', 'Queue', 'Tree', 'Graph'], 1],
      ['Which is NOT a pillar of OOP?', ['Encapsulation', 'Polymorphism', 'Compilation', 'Inheritance'], 2],
      ['Average time to look up a key in a hash table?', ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'], 0],
      ['Threads of one process share which of these?', ['Their stacks', 'Heap memory', 'CPU registers', 'Nothing'], 1]
    ]
  };

  let qs = [], i = 0, right = 0, wrong = [], topic = '';
  let cameraReady = false;

  const proctor = new CameraProctor({
    videoEl: $('#camVideo'),
    statusEl: $('#camStatus'),
    warnCountEl: $('#warnCount'),
    warnLogEl: $('#warnLog'),
    bannerEl: $('#warnBanner'),
    onBlocked: msg => {
      $$('#opts .opt').forEach(o => o.disabled = true);
      $('#next').disabled = true;
      toast(msg);
    }
  });

  $('#topic').innerHTML = Object.keys(BANK).map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('');

  const past = load('jg_tests', []).slice(-5).reverse();
  $('#history').innerHTML = past.length
    ? past.map(t => `<p class="row"><span>${esc(t.topic)}${t.warnings ? ` <small>(${Number(t.warnings) || 0} cam warnings)</small>` : ''}</span><b>${Number(t.score) || 0}%</b></p>`).join('')
    : '<p class="mute">No tests yet.</p>';

  async function verifyCameraGate() {
    const gate = $('#camGate'), msg = $('#camMsg'), btn = $('#start');
    btn.disabled = true;
    btn.textContent = 'Checking camera...';
    const check = await CameraProctor.hasCameraDevice();
    if (!check.ok) {
      cameraReady = false;
      gate.className = 'cam-gate fail';
      msg.textContent = check.reason;
      btn.textContent = 'Camera required to start';
      btn.disabled = true;
      return;
    }
    cameraReady = true;
    gate.className = 'cam-gate pass';
    msg.textContent = `Camera detected (${check.count} device${check.count > 1 ? 's' : ''}). Face and movement monitoring will turn on when you start.`;
    btn.textContent = 'Enable camera & start test';
    btn.disabled = false;
  }

  $('#recheck').onclick = verifyCameraGate;
  verifyCameraGate();

  $('#start').onclick = async () => {
    if (!cameraReady) {
      await verifyCameraGate();
      if (!cameraReady) return toast('A working camera is required to take this test.');
    }

    const btn = $('#start');
    btn.disabled = true;
    btn.textContent = 'Starting camera...';

    const cam = await proctor.startCamera();
    if (!cam.ok) {
      $('#camGate').className = 'cam-gate fail';
      $('#camMsg').textContent = cam.reason;
      btn.disabled = false;
      btn.textContent = 'Retry camera & start';
      return toast(cam.reason);
    }

    topic = BANK[$('#topic').value] ? $('#topic').value : Object.keys(BANK)[0];
    qs = BANK[topic];
    i = 0; right = 0; wrong = [];
    $('#setup').hidden = true;
    $('#run').hidden = false;
    $('#next').disabled = false;
    proctor.startMonitoring();
    show();
  };

  function show() {
    const [q, options] = qs[i];
    $('#q').textContent = q;
    $('#count').textContent = `Question ${i + 1} of ${qs.length}`;
    $('#bar').style.width = (i / qs.length * 100) + '%';
    $('#next').hidden = true;
    $('#next').textContent = i === qs.length - 1 ? 'See result' : 'Next question';
    $('#opts').innerHTML = options.map((o, k) => `<button type="button" class="opt" data-k="${k}">${esc(o)}</button>`).join('');
  }

  $('#opts').onclick = e => {
    const b = e.target.closest('.opt');
    if (!b || b.disabled) return;

    const answer = qs[i][2], chosen = +b.dataset.k;
    $$('#opts .opt').forEach((o, k) => { o.disabled = true; if (k === answer) o.classList.add('right'); });

    if (chosen === answer) right++;
    else { b.classList.add('wrong'); wrong.push(qs[i]); }

    $('#next').hidden = false;
  };

  $('#next').onclick = () => ++i < qs.length ? show() : finish();

  function finish() {
    const warnings = proctor.warnings.slice();
    proctor.stop();

    const score = Math.round(right / qs.length * 100);

    save('jg_tests', [...load('jg_tests', []), { topic, score, warnings: warnings.length, time: Date.now() }]);
    log(`Took the ${topic} test: ${score}% (${warnings.length} warnings)`);

    $('#run').hidden = true;
    $('#done').hidden = false;
    $('#verdict').textContent = score >= 80 ? 'Strong result' : score >= 60 ? 'Good start' : 'Keep practicing';
    $('#detail').textContent = `${right} of ${qs.length} correct in ${topic}.`;

    $('#proctorSummary').innerHTML = warnings.length
      ? `<b>Camera proctoring:</b> ${warnings.length} warning(s) recorded (${esc(warnings.slice(0, 3).map(w => w.msg).join(' · '))}).`
      : '<b>Camera proctoring:</b> 0 warnings. You stayed centered throughout the test.';

    $('#review').innerHTML = wrong.length
      ? '<h3 style="font-size:1.05rem">Review these</h3>' + wrong.map(([q, o, a]) => `<p class="row"><span>${esc(q)}</span><b>${esc(o[a])}</b></p>`).join('')
      : '<p class="mute">You got every question right.</p>';

    setTimeout(() => $('#ring').style.setProperty('--p', score), 80);
    animateCount($('#pct'), score, '%');
  }

  window.addEventListener('beforeunload', () => proctor.stop());
})();
