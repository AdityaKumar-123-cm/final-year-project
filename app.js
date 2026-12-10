/* =========================================================
   JOBGENIE - SHARED CODE (loaded on every page)
   ---------------------------------------------------------
   1. Small helpers
   2. Theme (light / dark)
   3. Sample jobs
   4. Skill match + job card + Save / Apply buttons
   5. Score helpers (profile, resume, growth)
   6. Page setup (homepage, login, app pages)
   7. Scroll animation

   Everything is saved in localStorage, so data stays in
   this browser only. These are the keys we use:
     jg_user, jg_session, jg_profile, jg_photo, jg_resume,
     jg_saved, jg_applied, jg_log, jg_tests, jg_interviews, jg_theme
   ========================================================= */


/* =========================================================
   1. SMALL HELPERS
   ========================================================= */

const $  = (s, p = document) => p.querySelector(s);          // find one element
const $$ = (s, p = document) => [...p.querySelectorAll(s)];  // find many elements

const load = (k, d) => JSON.parse(localStorage.getItem(k) ?? 'null') ?? d;   // read saved data
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));            // write saved data

// Makes user text safe before it goes into HTML
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Small message at the bottom of the screen
function toast(msg) {
  let t = $('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    document.body.append(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2200);
}

// Adds a line to "Recent activity" on the dashboard
function log(text) {
  save('jg_log', [{ text, time: Date.now() }, ...load('jg_log', [])].slice(0, 20));
}

// Animates bars: put data-w="60" (width %) or data-h="60" (height %) on an element, then call grow()
function grow(root = document) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('[data-w]', root).forEach(el => el.style.width  = el.dataset.w + '%');
    $$('[data-h]', root).forEach(el => el.style.height = el.dataset.h + '%');
  }));
}


/* =========================================================
   2. THEME (light / dark)
   ========================================================= */

document.body.classList.add('js');
document.documentElement.dataset.theme = load('jg_theme', 'light');

function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  save('jg_theme', next);
}


/* =========================================================
   3. SAMPLE JOBS
   Made-up companies. Replace this list with real data later.
   ========================================================= */

const JOBS = [
  { id: 1,  title: 'Frontend Developer Intern', company: 'Northwind Labs',     loc: 'Remote',    type: 'Internship', pay: '₹25k/month', skills: ['HTML', 'CSS', 'JavaScript', 'Git'] },
  { id: 2,  title: 'Software Engineer I',       company: 'Brightpath Systems', loc: 'Bengaluru', type: 'Full-time',  pay: '₹8–12 LPA',  skills: ['Java', 'Data Structures', 'SQL', 'Git'] },
  { id: 3,  title: 'Backend Developer',         company: 'Kite Payments',      loc: 'Pune',      type: 'Full-time',  pay: '₹10–14 LPA', skills: ['Node.js', 'SQL', 'REST APIs', 'Docker'] },
  { id: 4,  title: 'SDE Intern',                company: 'Orbit Cloud',        loc: 'Hyderabad', type: 'Internship', pay: '₹40k/month', skills: ['Data Structures', 'Algorithms', 'Python', 'Git'] },
  { id: 5,  title: 'Full Stack Developer',      company: 'Lumen Health',       loc: 'Remote',    type: 'Full-time',  pay: '₹9–13 LPA',  skills: ['React', 'Node.js', 'MongoDB', 'JavaScript'] },
  { id: 6,  title: 'Junior Java Developer',     company: 'Eastbank Tech',      loc: 'Kolkata',   type: 'Full-time',  pay: '₹5–7 LPA',   skills: ['Java', 'Spring Boot', 'SQL', 'OOP'] },
  { id: 7,  title: 'Data Analyst Intern',       company: 'Grainly',            loc: 'Remote',    type: 'Internship', pay: '₹15k/month', skills: ['Python', 'SQL', 'Excel', 'Statistics'] },
  { id: 8,  title: 'QA Automation Engineer',    company: 'Tessera Soft',       loc: 'Bengaluru', type: 'Full-time',  pay: '₹6–9 LPA',   skills: ['Selenium', 'Java', 'SQL', 'Git'] },
  { id: 9,  title: 'React Developer',           company: 'Pixelforge',         loc: 'Remote',    type: 'Full-time',  pay: '₹7–11 LPA',  skills: ['React', 'JavaScript', 'CSS', 'REST APIs'] },
  { id: 10, title: 'Python Developer Intern',   company: 'Sagebyte',           loc: 'Kolkata',   type: 'Internship', pay: '₹20k/month', skills: ['Python', 'Django', 'SQL', 'Git'] },
  { id: 11, title: 'Cloud Support Engineer',    company: 'Skylark Infra',      loc: 'Pune',      type: 'Full-time',  pay: '₹6–8 LPA',   skills: ['Linux', 'AWS', 'Networking', 'Python'] },
  { id: 12, title: 'Android Developer Intern',  company: 'Appsmith Studio',    loc: 'Hyderabad', type: 'Internship', pay: '₹18k/month', skills: ['Kotlin', 'Java', 'Android', 'Git'] }
];

// Every skill used by any job (no repeats, A to Z)
const ALL_SKILLS = [...new Set(JOBS.flatMap(j => j.skills))].sort();


/* =========================================================
   4. SKILL MATCH + JOB CARD + SAVE / APPLY
   ========================================================= */

// The user's profile skills in lower case
const mySkills = () => (load('jg_profile', {}).skills || []).map(s => s.toLowerCase());

// Registry of live-fetched jobs so Save / Apply works for external roles too
const LIVE_JOBS = new Map(load('jg_live_cache', []).map(j => [j.id, j]));
const findJob = id => JOBS.find(x => x.id === id) || LIVE_JOBS.get(id);

function cacheLiveJobs(list) {
  list.forEach(j => LIVE_JOBS.set(j.id, j));
  save('jg_live_cache', [...LIVE_JOBS.values()].slice(-60));
}

// Which job skills the user has, which are missing, and the match %
function matchInfo(job) {
  const mine = mySkills();
  const skills = job.skills || [];
  if (!skills.length) return { have: [], miss: [], pct: 0 };
  const have = skills.filter(s => mine.includes(s.toLowerCase()));
  const miss = skills.filter(s => !have.includes(s));
  return { have, miss, pct: Math.round(have.length / skills.length * 100) };
}

// HTML for one job. "picked" = skills chosen in the skill finder
function jobCard(j, picked = []) {
  const mine = mySkills();
  const saved   = load('jg_saved', []).includes(j.id);
  const applied = load('jg_applied', []).includes(j.id);
  const m = matchInfo(j);
  const skills = j.skills || [];

  const skillTags = skills.slice(0, 6).map(s => {
    const cls = picked.some(p => p.toLowerCase() === s.toLowerCase()) ? 'pick' : mine.includes(s.toLowerCase()) ? 'have' : '';
    return `<span class="tag ${cls}">${esc(s)}</span>`;
  }).join('');

  const fit = mine.length && skills.length
    ? `<p class="fit">You match ${m.have.length} of ${skills.length} skills. ${m.miss.length ? 'Learn: ' + esc(m.miss.slice(0, 4).join(', ')) + '.' : 'Full match.'}</p>`
    : '';

  const sourceBadge = j.url ? `<span class="tag live">Live · Remotive</span>` : '';
  const payTag = j.pay ? `<span class="tag">${esc(j.pay)}</span>` : '';
  const applyBtn = j.url
    ? `<a class="btn" href="${esc(j.url)}" target="_blank" rel="noopener noreferrer" data-ext-apply="${esc(j.id)}">View & apply ↗</a>`
    : `<button class="btn" data-apply="${j.id}" ${applied ? 'disabled' : ''}>${applied ? 'Applied' : 'Apply'}</button>`;

  return `
    <article class="card">
      <h3>${esc(j.title)}</h3>
      <p><b>${esc(j.company)}</b></p>
      <div class="tags">
        ${sourceBadge}<span class="tag">${esc(j.type)}</span><span class="tag">${esc(j.loc)}</span>${payTag}
      </div>
      ${skills.length ? `<p class="label">Skills required</p><div class="tags">${skillTags}</div>` : ''}
      ${fit}
      <div class="acts">
        ${applyBtn}
        <button class="btn ghost" data-save="${esc(j.id)}" aria-pressed="${saved}">${saved ? 'Saved' : 'Save'}</button>
      </div>
    </article>`;
}

// One click handler for every Save / Apply button on any page
document.addEventListener('click', e => {
  const b = e.target.closest('[data-save],[data-apply],[data-ext-apply]');
  if (!b) return;

  const isExt = 'extApply' in b.dataset;
  const apply = 'apply' in b.dataset || isExt;
  const rawId = b.dataset.save || b.dataset.apply || b.dataset.extApply;
  const id    = /^\d+$/.test(rawId) ? +rawId : rawId;
  const key   = apply ? 'jg_applied' : 'jg_saved';
  const list  = load(key, []);
  const job   = findJob(id) || { title: 'Role', company: 'company' };

  if (apply) {
    if (!list.includes(id)) list.push(id);
    if (!isExt) {
      b.textContent = 'Applied';
      b.disabled = true;
      toast('Applied to ' + job.company);
    }
    log(`Applied to ${job.title} at ${job.company}`);
  } else if (list.includes(id)) {
    list.splice(list.indexOf(id), 1);
    b.textContent = 'Save';
    b.setAttribute('aria-pressed', false);
    toast('Removed from saved');
  } else {
    list.push(id);
    b.textContent = 'Saved';
    b.setAttribute('aria-pressed', true);
    toast('Job saved');
    log('Saved ' + job.title);
  }
  save(key, list);
});


/* =========================================================
   5. SCORE HELPERS
   ========================================================= */

// The 8 profile fields (used for "profile strength")
const FIELDS = { name: 'Full name', email: 'Email', phone: 'Phone', college: 'College', branch: 'Branch', role: 'Target role', skills: 'Skills', about: 'About you' };

// Which of those fields are filled in
const filled = p => Object.keys(FIELDS).filter(k => p[k] && p[k].length);

const profilePct = () => Math.round(filled(load('jg_profile', {})).length / 8 * 100);

// How complete the resume is (0 to 100)
function resumePct() {
  const r = load('jg_resume', {});
  const has = e => Object.values(e || {}).some(v => String(v).trim());
  const basics = ['name', 'email', 'phone', 'summary', 'skills'].filter(k => r[k] && String(r[k]).trim()).length;
  const lists  = ['education', 'projects'].filter(k => Array.isArray(r[k]) && r[k].some(has)).length;
  const links  = (r.github || r.linkedin) ? 1 : 0;
  return Math.round((basics + lists + links) / 8 * 100);
}

// Average score of a list like [{score: 70}, {score: 90}]
const avg = list => list.length ? Math.round(list.reduce((s, x) => s + x.score, 0) / list.length) : 0;

// Overall job readiness = average of profile, resume, tests and interviews
const readiness = () => Math.round((profilePct() + resumePct() + avg(load('jg_tests', [])) + avg(load('jg_interviews', []))) / 4);

// Refreshes the photo and name in the top bar
function setHeaderMe() {
  const name  = load('jg_profile', {}).name || load('jg_user', {}).name || '';
  const photo = load('jg_photo', '');
  const av = $('.top .avatar'), nm = $('.top .uname');
  if (av) av.innerHTML = photo ? `<img src="${photo}" alt="">` : esc((name[0] || 'J').toUpperCase());
  if (nm) nm.textContent = name || 'Your name';
}


/* =========================================================
   6. PAGE SETUP
   Each page has <body data-page="...">. We use it to decide
   what to do: home, login, or one of the app pages.
   ========================================================= */

const page = document.body.dataset.page;
const loggedIn = load('jg_session', false);


/* ---------- 6a. HOMEPAGE ---------- */
if (page === 'home') {

  // Logged-in visitors get a shortcut to the dashboard
  if (loggedIn) {
    $('#navLogin').hidden = true;
    $$('.start').forEach(a => { a.textContent = 'Open dashboard'; a.href = 'dashboard.html'; });
  }


/* ---------- 6b. LOGIN / SIGN UP PAGE ---------- */
} else if (page === 'login') {

  if (loggedIn) location.replace('dashboard.html');

  let mode = 'login';
  const copy = {
    login:  ['Welcome back',        'Log in to pick up where you left off.', 'Log in'],
    signup: ['Make your first wish', 'Create a free account in 20 seconds.',  'Create account']
  };

  // Switch between "Log in" and "Sign up"
  $$('.tabs button').forEach(b => b.onclick = () => {
    mode = b.dataset.mode;
    $$('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('#nameRow').hidden = mode === 'login';
    [$('#title').textContent, $('#sub').textContent, $('#go').textContent] = copy[mode];
    $('#err').textContent = '';
  });

  // login.html?mode=signup opens on the Sign up tab
  if (new URLSearchParams(location.search).get('mode') === 'signup') $('[data-mode="signup"]').click();

  $('#show').onchange = e => $('#pass').type = e.target.checked ? 'text' : 'password';

  $('#form').onsubmit = e => {
    e.preventDefault();
    const err = $('#err'), email = $('#email').value.trim().toLowerCase();
    const pass = $('#pass').value, name = $('#name').value.trim(), user = load('jg_user', null);

    if (!/^\S+@\S+\.\S+$/.test(email)) return err.textContent = 'Enter a valid email address.';

    if (mode === 'signup') {
      if (!name) return err.textContent = 'Enter your name.';
      if (pass.length < 6) return err.textContent = 'Password needs at least 6 characters.';
      save('jg_user', { name, email, pass });
      save('jg_profile', { name, email });
    } else if (!user) {
      return err.textContent = 'No account yet. Choose Sign up first.';
    } else if (user.email !== email || user.pass !== pass) {
      return err.textContent = 'Email or password is wrong.';
    }

    save('jg_session', true);
    location.href = 'dashboard.html';
  };


/* ---------- 6c. NOT LOGGED IN -> go to login ---------- */
} else if (!loggedIn) {

  location.replace('login.html');


/* ---------- 6d. APP PAGES (sidebar + top bar) ---------- */
} else {

  // Edit this list to add or rename pages in the sidebar
  const links = [
    ['dashboard', 'Dashboard'],
    ['jobs',      'Find jobs'],
    ['resume',    'Resume builder'],
    ['tests',     'Skill tests'],
    ['interview', 'Mock interview'],
    ['profile',   'My profile']
  ];

  // Sidebar
  document.body.insertAdjacentHTML('afterbegin', `
    <aside class="side">
      <a href="index.html" class="logo"><img src="LOGO1.png" alt="JobGenie home"></a>
      ${links.map(([p, t]) => `<a href="${p}.html" class="${p === page ? 'on' : ''}">${t}</a>`).join('')}
      <button class="out" id="logout">Log out</button>
    </aside>
    <div class="shade"></div>`);

  // Top bar (title comes from <main data-title="..." data-sub="...">)
  const main = $('main');
  main.insertAdjacentHTML('afterbegin', `
    <header class="top">
      <button class="menu" aria-label="Open menu">☰</button>
      <div class="ttl"><h1>${main.dataset.title}</h1><p>${main.dataset.sub}</p></div>
      <button class="theme" id="theme" aria-label="Switch between light and dark mode">◐</button>
      <a href="profile.html" class="me" title="My profile"><span class="avatar"></span><span class="uname"></span></a>
    </header>`);
  setHeaderMe();

  $('.menu').onclick  = () => document.body.classList.toggle('nav');
  $('.shade').onclick = () => document.body.classList.remove('nav');
  $('#theme').onclick = toggleTheme;
  $('#logout').onclick = () => { save('jg_session', false); location.href = 'index.html'; };
}


/* =========================================================
   7. SCROLL ANIMATION
   Any element with class="reveal" fades in when scrolled into view.
   ========================================================= */

if ('IntersectionObserver' in window) {
  const watcher = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); watcher.unobserve(e.target); }
  }), { threshold: .15 });
  $$('.reveal').forEach(el => watcher.observe(el));
} else {
  $$('.reveal').forEach(el => el.classList.add('in'));
}
