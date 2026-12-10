/* =========================================================
   MOCK INTERVIEW SCRIPT
   ========================================================= */

(() => {
  const BANK = {
    'Web development': [
      ['Explain the difference between let, const and var.',                  ['scope', 'block', 'reassign', 'hoist', 'function']],
      ['What happens when you type a URL in the browser and press Enter?',    ['dns', 'server', 'request', 'response', 'render', 'http']],
      ['How do you make a website responsive?',                               ['media quer', 'flexbox', 'grid', 'viewport', 'mobile', 'relative']],
      ['What is the difference between == and === in JavaScript?',            ['type', 'coercion', 'strict', 'value', 'compare']],
      ['Describe a project you built and the hardest bug you fixed in it.',   ['project', 'bug', 'debug', 'fixed', 'learned', 'tested']]
    ],
    'Backend and databases': [
      ['What is REST and what makes an API RESTful?',                         ['http', 'get', 'post', 'resource', 'stateless', 'json']],
      ['Explain SQL joins with an example.',                                  ['inner', 'left', 'table', 'key', 'match', 'rows']],
      ['What is the difference between authentication and authorization?',    ['identity', 'login', 'permission', 'role', 'token', 'access']],
      ['How would you design a URL shortener?',                               ['hash', 'database', 'redirect', 'unique', 'id', 'cache']],
      ['Why use a database index, and what does it cost?',                    ['search', 'faster', 'lookup', 'write', 'storage', 'query']]
    ],
    'DSA and core CS': [
      ['Explain the difference between an array and a linked list.',          ['index', 'memory', 'insert', 'pointer', 'contiguous', 'access']],
      ['Compare O(n) and O(log n) with an example.',                          ['time', 'input', 'binary search', 'grows', 'loop', 'halves']],
      ['How does a hash map work internally?',                                ['hash', 'key', 'bucket', 'collision', 'array', 'constant']],
      ['Explain recursion and when you would avoid it.',                      ['base case', 'stack', 'call', 'itself', 'overflow', 'iteration']],
      ['What is the difference between a process and a thread?',              ['memory', 'share', 'lightweight', 'context', 'cpu', 'isolated']]
    ],
    'HR round': [
      ['Tell me about yourself.',                                             ['student', 'project', 'skills', 'interested', 'role', 'learning']],
      ['Why do you want to work in software development?',                    ['problem', 'build', 'learn', 'impact', 'create', 'technology']],
      ['Describe a time you disagreed with a teammate. What happened?',       ['team', 'listened', 'discussed', 'solution', 'result', 'communicat']],
      ['What is your biggest weakness?',                                      ['improve', 'learning', 'working on', 'example', 'feedback', 'practice']],
      ['Where do you see yourself in three years?',                           ['grow', 'learn', 'role', 'team', 'skills', 'lead']]
    ]
  };

  const SKILL_BANK = {
    'html':            ['How do semantic HTML tags improve accessibility and SEO?', ['header', 'main', 'screen reader', 'meaning', 'seo', 'nav']],
    'css':             ['When would you choose CSS Flexbox vs CSS Grid?', ['one-dimensional', 'two-dimensional', 'row', 'column', 'layout', 'align']],
    'javascript':      ['Explain closures or async/await in JavaScript with an example.', ['function', 'scope', 'promise', 'async', 'await', 'callback']],
    'react':           ['How do React state and props differ, and when does a component re-render?', ['state', 'props', 'parent', 'immutable', 'render', 'hook']],
    'node.js':         ['How does the Node.js event loop handle asynchronous I/O?', ['single', 'non-blocking', 'callback', 'event loop', 'queue', 'async']],
    'python':          ['Compare Python lists, tuples, and dictionaries and when to use each.', ['mutable', 'immutable', 'key', 'value', 'order', 'lookup']],
    'java':            ['Explain polymorphism and interfaces in Java with an example.', ['override', 'overload', 'interface', 'class', 'implement', 'object']],
    'sql':             ['What is the difference between WHERE and HAVING, and how do indexes help?', ['filter', 'group', 'aggregate', 'index', 'query', 'faster']],
    'data structures': ['How do you choose between a stack, queue, and hash map?', ['lifo', 'fifo', 'key', 'lookup', 'order', 'time']],
    'algorithms':      ['Explain binary search or sorting complexity and an edge case you watch for.', ['sorted', 'mid', 'log n', 'edge', 'complexity', 'time']],
    'rest apis':       ['How do you design clean REST endpoints, status codes, and error handling?', ['http', 'get', 'post', 'status', 'json', 'stateless']],
    'docker':          ['What problem does Docker solve, and how does an image differ from a container?', ['environment', 'image', 'container', 'isolated', 'build', 'run']],
    'mongodb':         ['When would you pick MongoDB over a relational SQL database?', ['document', 'schema', 'json', 'relation', 'join', 'scale']],
    'spring boot':     ['How does dependency injection work in Spring Boot?', ['bean', 'ioc', 'autowired', 'service', 'test', 'coupling']],
    'oop':             ['Explain encapsulation and inheritance with a real-world example.', ['class', 'private', 'method', 'extend', 'reuse', 'data']],
    'django':          ['Explain Django\'s MTV architecture and how migrations work.', ['model', 'view', 'template', 'orm', 'database', 'migrate']],
    'aws':             ['How would you host a full-stack web app on AWS securely?', ['ec2', 's3', 'rds', 'iam', 'security', 'scale']],
    'linux':           ['Which Linux commands do you use to inspect running processes, logs, and permissions?', ['ps', 'grep', 'chmod', 'tail', 'top', 'process']],
    'networking':      ['Explain the difference between TCP and UDP, and what HTTPS adds.', ['handshake', 'reliable', 'packet', 'tls', 'encrypt', 'port']],
    'git':             ['How do you resolve a Git merge conflict cleanly without losing work?', ['branch', 'diff', 'merge', 'commit', 'stage', 'test']],
    'android':         ['Explain the Android Activity lifecycle and how you preserve state.', ['oncreate', 'onpause', 'onresume', 'state', 'viewmodel', 'rotate']],
    'kotlin':          ['How does Kotlin prevent NullPointerExceptions compared to Java?', ['nullable', 'safe call', 'elvis', 'type', 'null', 'compiler']],
    'selenium':        ['How do you avoid flaky UI tests in Selenium?', ['wait', 'explicit', 'locator', 'selector', 'timeout', 'stable']],
    'excel':           ['How would you clean messy data and summarize trends in Excel?', ['pivot', 'lookup', 'filter', 'clean', 'formula', 'chart']],
    'statistics':      ['Explain mean vs median and when p-value or correlation can mislead.', ['outlier', 'distribution', 'skew', 'correlation', 'causation', 'sample']]
  };

  const allJobs = [...JOBS, ...[...LIVE_JOBS.values()]];
  const getResume = () => load('jg_resume', {});
  const getProfile = () => load('jg_profile', {});

  function resumeSkillsList() {
    const r = getResume(), p = getProfile();
    const fromResume = typeof r.skills === 'string' ? r.skills.split(',').map(s => SEC.sanitizeRetrievedText(s, 40)).filter(Boolean) : [];
    const fromProfile = Array.isArray(p.skills) ? p.skills.map(s => SEC.sanitizeRetrievedText(s, 40)).filter(Boolean) : [];
    return [...new Set([...fromResume, ...fromProfile])];
  }

  // Control 05: Sanitize retrieved job & resume fields before composing interview prompts
  function buildPersonalizedQuestions(job) {
    const r = getResume(), p = getProfile();
    const jobTitle = SEC.sanitizeRetrievedText(job.title || 'Software Developer', 80);
    const jobCompany = SEC.sanitizeRetrievedText(job.company || 'the company', 60);
    const mySkillsList = resumeSkillsList();
    const myLower = mySkillsList.map(s => s.toLowerCase());
    const jobSkills = (job.skills && job.skills.length ? job.skills : ['JavaScript', 'SQL', 'Git'])
      .map(s => SEC.sanitizeRetrievedText(s, 32))
      .filter(Boolean);
    const matched = jobSkills.filter(s => myLower.includes(s.toLowerCase()));
    const missing = jobSkills.filter(s => !myLower.includes(s.toLowerCase()));

    const hasVal = obj => obj && Object.values(obj).some(v => String(v || '').trim());
    const projects = Array.isArray(r.projects) ? r.projects.filter(hasVal) : [];
    const exps = Array.isArray(r.experience) ? r.experience.filter(hasVal) : [];

    const qsOut = [];

    if (projects.length) {
      const pr = projects[0];
      const prTitle = SEC.sanitizeRetrievedText(pr.title || 'your project', 80);
      const prTech = SEC.sanitizeRetrievedText(pr.tech || '', 80);
      const techTerms = prTech.toLowerCase().split(/[,\s/]+/).filter(w => w.length > 2);
      qsOut.push([
        `On your resume you listed "${prTitle}"${prTech ? ` using ${prTech}` : ''}. Walk me through the architecture, the toughest bug you solved, and its outcome.`,
        [...new Set([...techTerms, 'architecture', 'bug', 'built', 'result', 'learned'])]
      ]);
    } else {
      qsOut.push([
        `Tell me about a software project you built that best prepares you for ${jobTitle} at ${jobCompany}. What did you build and how did you test it?`,
        [...jobSkills.map(s => s.toLowerCase()), 'project', 'built', 'tested', 'bug', 'result']
      ]);
    }

    const s1 = (matched[0] || jobSkills[0] || 'javascript').toLowerCase();
    qsOut.push(SKILL_BANK[s1] || [
      `How have you applied ${matched[0] || jobSkills[0]} in practice, and what best practices do you follow?`,
      [s1, 'example', 'project', 'performance', 'clean', 'test']
    ]);

    const s2 = (missing[0] || jobSkills[1] || jobSkills[0] || 'sql').toLowerCase();
    const q3 = (s2 !== s1 && SKILL_BANK[s2]) ? SKILL_BANK[s2] : [
      `This ${jobTitle} role lists ${missing[0] || jobSkills[1] || jobSkills[0]}. How would you ramp up or apply it on the job?`,
      [s2, 'learn', 'project', 'practice', 'documentation', 'build']
    ];
    qsOut.push(q3);

    if (exps.length) {
      const ex = exps[0];
      const exRole = SEC.sanitizeRetrievedText(ex.role || 'a team member', 60);
      const exCompany = SEC.sanitizeRetrievedText(ex.company || 'your organization', 60);
      qsOut.push([
        `During your time as ${exRole} at ${exCompany}, describe a challenging task you owned and how you delivered it.`,
        ['team', 'problem', 'solution', 'deadline', 'tested', 'result']
      ]);
    } else {
      qsOut.push([
        `Imagine a production issue happens right after your ${jobTitle} release at ${jobCompany}. How do you debug, communicate, and prevent it from recurring?`,
        ['logs', 'reproduce', 'root cause', 'fix', 'test', 'monitor']
      ]);
    }

    const rolePitch = SEC.sanitizeRetrievedText(r.title || p.role || '', 60);
    qsOut.push([
      `Why are you a strong fit for ${jobTitle} at ${jobCompany}, given your background${rolePitch ? ` as a ${rolePitch}` : ''}?`,
      [...matched.map(s => s.toLowerCase()), 'skills', 'project', 'learn', 'impact', 'role']
    ]);

    return qsOut;
  }

  function scoreAnswer(answer, terms) {
    const clipped = String(answer || '').slice(0, SEC.LIMITS.interviewAnswer);
    const text  = clipped.toLowerCase();
    const words = clipped.split(/\s+/).filter(Boolean).length;

    if (!words) return { total: 0, tips: ['Skipped. Even a short answer scores better than none.'] };

    const hits   = terms.filter(t => text.includes(t));
    const needed = Math.max(1, Math.ceil(terms.length * 0.5));
    const relevance = Math.min(1, hits.length / needed) * 5;
    const depth     = (words < 10 ? 0 : words < 30 ? 0.5 : words <= 160 ? 1 : 0.7) * 3;
    const example   = /(for example|for instance|e\.g|such as|in my project)/.test(text);
    const reason    = /(because|so that|therefore|as a result|which means)/.test(text);
    const clarity   = (example ? 1 : 0) + (reason ? 1 : 0);

    const tips = [];
    if (hits.length < needed) tips.push('Try mentioning: ' + terms.filter(t => !hits.includes(t)).slice(0, 3).join(', ') + '.');
    if (words < 30)           tips.push('Add more detail (aim for 40 to 120 words).');
    if (words > 160)          tips.push('Shorten it to the main points.');
    if (!example)             tips.push('Add a concrete example from your project.');

    return { total: Math.round((relevance + depth + clarity) * 10) / 10, tips };
  }

  let qs = [], i = 0, answers = [], topic = '', selectedJob = allJobs[0];
  let cameraReady = false;

  const proctor = new CameraProctor({
    videoEl: $('#camVideo'),
    statusEl: $('#camStatus'),
    warnCountEl: $('#warnCount'),
    warnLogEl: $('#warnLog'),
    bannerEl: $('#warnBanner'),
    onBlocked: msg => {
      $('#next').disabled = true;
      toast(msg);
    }
  });

  $('#role').innerHTML = [
    '<option value="PERSONALIZED">Personalized: Based on my Resume &amp; Target Job</option>',
    ...Object.keys(BANK).map(k => `<option value="${esc(k)}">${esc(k)}</option>`)
  ].join('');

  $('#jobPick').innerHTML = allJobs.map(j =>
    `<option value="${esc(j.id)}">${esc(j.title)} — ${esc(j.company)}</option>`
  ).join('');

  function refreshContextBox() {
    const isPersonal = $('#role').value === 'PERSONALIZED';
    $('#jobPickWrap').hidden = !isPersonal;
    if (!isPersonal) return;

    const id = /^\d+$/.test($('#jobPick').value) ? +$('#jobPick').value : $('#jobPick').value;
    selectedJob = allJobs.find(j => j.id === id) || allJobs[0];

    const r = getResume(), mySkillsList = resumeSkillsList();
    const projects = Array.isArray(r.projects) ? r.projects.filter(p => Object.values(p || {}).some(v => String(v).trim())) : [];
    const jobSkills = selectedJob.skills || [];
    const matched = jobSkills.filter(s => mySkillsList.some(m => m.toLowerCase() === String(s).toLowerCase()));

    $('#ctxInfo').innerHTML = `
      <p><b>Resume snapshot:</b> ${esc(r.name || getProfile().name || 'Not set')} · ${projects.length} project(s) · ${mySkillsList.length} skill(s)</p>
      <p style="margin-top:4px"><b>Target job skills:</b> ${jobSkills.length ? esc(jobSkills.join(', ')) : 'General software'} (${matched.length} matched)</p>
      ${!mySkillsList.length && !projects.length ? '<p class="mute" style="margin-top:6px">Tip: Fill in your <a href="resume.html" style="text-decoration:underline">Resume builder</a> first for project-specific questions.</p>' : ''}
    `;
  }

  $('#role').onchange = refreshContextBox;
  $('#jobPick').onchange = refreshContextBox;
  refreshContextBox();

  const past = load('jg_interviews', []).slice(-5).reverse();
  $('#history').innerHTML = past.length
    ? past.map(t => `<p class="row"><span>${esc(t.topic)}${t.warnings ? ` <small>(${Number(t.warnings) || 0} cam warnings)</small>` : ''}</span><b>${Number(t.score) || 0}/100</b></p>`).join('')
    : '<p class="mute">No rounds yet.</p>';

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
    btn.textContent = 'Enable camera & start interview';
    btn.disabled = false;
  }

  $('#recheck').onclick = verifyCameraGate;
  verifyCameraGate();

  $('#start').onclick = async () => {
    if (!cameraReady) {
      await verifyCameraGate();
      if (!cameraReady) return toast('A working camera is required to take this interview.');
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

    const mode = $('#role').value;
    if (mode === 'PERSONALIZED') {
      qs = buildPersonalizedQuestions(selectedJob);
      topic = `Resume + ${SEC.sanitizeRetrievedText(selectedJob.title, 60)}`;
    } else {
      topic = BANK[mode] ? mode : Object.keys(BANK)[0];
      qs = BANK[topic];
    }

    i = 0; answers = [];
    $('#setup').hidden = true;
    $('#run').hidden = false;
    $('#next').disabled = false;
    proctor.startMonitoring();
    show();
  };

  function show() {
    $('#q').textContent = qs[i][0];
    $('#count').textContent = `Question ${i + 1} of ${qs.length}`;
    $('#bar').style.width = (i / qs.length * 100) + '%';
    $('#next').textContent = i === qs.length - 1 ? 'Finish and see score' : 'Next question';
    $('#ans').value = '';
    $('#ans').focus();
  }

  $('#next').onclick = () => {
    const val = $('#ans').value.trim();
    const lenCheck = SEC.enforceInputLength(val, SEC.LIMITS.interviewAnswer, 'Answer');
    if (!lenCheck.ok) return toast(lenCheck.reason);
    answers.push(val);
    ++i < qs.length ? show() : finish();
  };

  function finish() {
    const warnings = proctor.warnings.slice();
    proctor.stop();

    const marked = qs.map((q, k) => scoreAnswer(answers[k], q[1]));
    const score  = Math.round(marked.reduce((s, m) => s + m.total, 0) / (qs.length * 10) * 100);

    save('jg_interviews', [...load('jg_interviews', []), { topic, score, warnings: warnings.length, time: Date.now() }]);
    log(`Mock interview (${topic}): ${score}/100 (${warnings.length} warnings)`);

    $('#run').hidden = true;
    $('#done').hidden = false;
    $('#verdict').textContent = score >= 80 ? 'Strong round' : score >= 60 ? 'Good round' : score >= 40 ? 'Getting there' : 'Needs practice';
    $('#detail').textContent = `${topic}. Your score out of 100.`;

    $('#proctorSummary').innerHTML = warnings.length
      ? `<b>Camera proctoring:</b> ${warnings.length} warning(s) recorded (${esc(warnings.slice(0, 3).map(w => w.msg).join(' · '))}).`
      : '<b>Camera proctoring:</b> 0 warnings. You stayed centered throughout the interview.';

    $('#results').innerHTML = qs.map((q, k) => `
      <div class="row">
        <span>${esc(q[0])}${marked[k].tips.map(t => `<small class="tip">${esc(t)}</small>`).join('')}</span>
        <b>${marked[k].total}/10</b>
      </div>`).join('');

    setTimeout(() => $('#ring').style.setProperty('--p', score), 80);
    animateCount($('#pct'), score);
  }

  window.addEventListener('beforeunload', () => proctor.stop());
})();
