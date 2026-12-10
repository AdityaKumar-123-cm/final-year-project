/* =========================================================
   DASHBOARD SCRIPT
   ========================================================= */

(() => {
  const p       = load('jg_profile', {});
  const tests   = load('jg_tests', []);
  const ints    = load('jg_interviews', []);
  const applied = load('jg_applied', []);
  const ready   = readiness();
  const hour    = new Date().getHours();

  const steps = [
    [profilePct() < 100, 'Finish your profile',    'profile.html',   'Your profile fills in your resume and your job matches.'],
    [resumePct() < 80,   'Build your resume',      'resume.html',    'A strong resume is the first thing employers see.'],
    [!tests.length,      'Take a skill test',      'tests.html',     'A short quiz shows which skills need work.'],
    [!ints.length,       'Practice an interview',  'interview.html', 'Five questions and a score out of 100.'],
    [!applied.length,    'Apply to a job',         'jobs.html',      'You are ready. Find a role that matches your skills.']
  ];
  const next = steps.find(s => s[0]) || [0, 'Find more jobs', 'jobs.html', 'You are all set up. Keep practicing and applying.'];

  $('#hello').textContent = (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening') + ', ' + (p.name || 'there').split(' ')[0] + '.';
  $('#msg').textContent = next[3];
  $('#cta').textContent = next[1];
  $('#cta').href = next[2];

  setTimeout(() => $('#ring').style.setProperty('--p', ready), 80);
  animateCount($('#pct'), ready, '%');

  $('#sTests').textContent   = tests.length;
  $('#sInts').textContent    = ints.length;
  $('#sApplied').textContent = applied.length;
  $('#sSaved').textContent   = load('jg_saved', []).length;

  const all = [
    ...tests.map(x => ({ ...x, kind: 'test' })),
    ...ints.map(x => ({ ...x, kind: 'interview' }))
  ].sort((a, b) => a.time - b.time);

  $('#chart').innerHTML = all.length
    ? all.slice(-8).map(x => {
        const cls = x.kind === 'interview' ? 'interview' : 'test';
        const score = Math.max(0, Math.min(100, Math.round(Number(x.score) || 0)));
        return `<div class="col" title="${esc(x.topic)}"><i class="${cls}" data-h="${score}"></i><small>${score}</small></div>`;
      }).join('')
    : '<p class="mute">Take a skill test or a mock interview and your scores show up here.</p>';

  if (all.length >= 2) {
    const half = Math.floor(all.length / 2);
    const diff = avg(all.slice(half)) - avg(all.slice(0, half));
    const word = diff > 0 ? 'Up ' + diff + ' points' : diff < 0 ? 'Down ' + Math.abs(diff) + ' points' : 'No change';
    $('#trend').innerHTML = `<p class="trend ${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}">${esc(word)}</p><p class="mute">Your newer scores compared with your older ones.</p>`;
  } else {
    $('#trend').innerHTML = '<p class="mute">Complete two or more tests or interviews to see your growth.</p>';
  }

  const parts = [
    ['Profile',     profilePct()],
    ['Resume',      resumePct()],
    ['Skill tests', avg(tests)],
    ['Interviews',  avg(ints)]
  ];
  $('#breakdown').innerHTML = parts.map(([name, v]) =>
    `<div class="brk"><div><span>${esc(name)}</span><b>${v}%</b></div><div class="meter"><i data-w="${v}"></i></div></div>`
  ).join('');

  const ranked = [...JOBS].sort((a, b) => matchInfo(b).pct - matchInfo(a).pct);
  $('#jobs').innerHTML = ranked.slice(0, 3).map(j => jobCard(j)).join('');

  const activity = load('jg_log', []);
  $('#log').innerHTML = activity.length
    ? activity.slice(0, 6).map(x => `<p class="row"><span>${esc(x.text)}</span><small>${new Date(x.time).toLocaleDateString([], { day: 'numeric', month: 'short' })}</small></p>`).join('')
    : '<p class="mute">Nothing yet. Save a job or take a test and it shows up here.</p>';

  grow();
})();
