/* =========================================================
   JOBGENIE - SHARED CODE (loaded on every page)
   ---------------------------------------------------------
   1. Small helpers & safe storage
   2. Theme (light / dark)
   3. Sample jobs
   4. Skill match + job card + Save / Apply buttons
   5. Score helpers (profile, resume, growth)
   6. Auth & session helpers (salted SHA-256)
   7. Page setup (homepage, login, app pages)
   8. Scroll animation
   ========================================================= */


/* =========================================================
   1. SMALL HELPERS & SAFE STORAGE
   ========================================================= */

const $  = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];

const SEC = window.JGSecurity || {};
const esc = SEC.esc || (t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

function load(k, d) {
  try {
    const raw = localStorage.getItem(k);
    if (raw === null) return d;
    const parsed = JSON.parse(raw);
    return parsed ?? d;
  } catch (_) {
    return d;
  }
}

function save(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch (_) {
    return false;
  }
}

// Small message at the bottom of the screen
function toast(msg) {
  let t = $('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
    document.body.append(t);
  }
  t.textContent = String(msg ?? '');
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2400);
}

// Control 24: Redact emails, phones, and key/token patterns before writing logs
function log(text) {
  const clean = SEC.redactSensitive ? SEC.redactSensitive(text) : String(text ?? '').slice(0, 240);
  save('jg_log', [{ text: clean, time: Date.now() }, ...load('jg_log', [])].slice(0, 20));
}

function logSecurity(event, outcome = 'blocked') {
  const actor = getSessionEmail() || 'anonymous';
  const entry = {
    id: Math.random().toString(36).slice(2, 10),
    actor: SEC.redactSensitive ? SEC.redactSensitive(actor) : '[ACTOR]',
    event: String(event || '').slice(0, 80),
    outcome: String(outcome || '').slice(0, 30),
    time: Date.now()
  };
  save('jg_sec_log', [entry, ...load('jg_sec_log', [])].slice(0, 20));
}

// Animates bars smoothly
function grow(root = document) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('[data-w]', root).forEach(el => { el.style.width  = el.dataset.w + '%'; });
    $$('[data-h]', root).forEach(el => { el.style.height = el.dataset.h + '%'; });
  }));
}

// Smooth 60fps number counter with reduced-motion support
function animateCount(el, target, suffix = '') {
  if (!el) return;
  const end = Math.max(0, Math.round(Number(target) || 0));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || end === 0) {
    el.textContent = end + suffix;
    return;
  }
  const duration = 650;
  const start = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(end * eased) + suffix;
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}


/* =========================================================
   2. THEME (light / dark)
   ========================================================= */

document.body.classList.add('js');
document.documentElement.dataset.theme = load('jg_theme', 'light') === 'dark' ? 'dark' : 'light';

function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  save('jg_theme', next);
}


/* =========================================================
   3. SAMPLE JOBS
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

const ALL_SKILLS = [...new Set(JOBS.flatMap(j => j.skills))].sort();


/* =========================================================
   4. SKILL MATCH + JOB CARD + SAVE / APPLY
   ========================================================= */

const mySkills = () => (load('jg_profile', {}).skills || []).map(s => String(s).toLowerCase());

// Validate any cached external jobs on load (Control 17 & 19)
const rawCachedJobs = load('jg_live_cache', []);
const LIVE_JOBS = new Map(
  (Array.isArray(rawCachedJobs) ? rawCachedJobs : [])
    .filter(j => j && j.id && j.title && j.company && (!j.url || (SEC.safeExternalUrl ? SEC.safeExternalUrl(j.url) : /^https:\/\//i.test(j.url))))
    .map(j => [j.id, j])
);
const findJob = id => JOBS.find(x => x.id === id) || LIVE_JOBS.get(id);

function cacheLiveJobs(list) {
  (list || []).forEach(j => {
    if (j && j.id && (!j.url || (SEC.safeExternalUrl ? SEC.safeExternalUrl(j.url) : /^https:\/\//i.test(j.url)))) {
      LIVE_JOBS.set(j.id, j);
    }
  });
  save('jg_live_cache', [...LIVE_JOBS.values()].slice(-60));
}

function matchInfo(job) {
  const mine = mySkills();
  const skills = job.skills || [];
  if (!skills.length) return { have: [], miss: [], pct: 0 };
  const have = skills.filter(s => mine.includes(String(s).toLowerCase()));
  const miss = skills.filter(s => !have.includes(s));
  return { have, miss, pct: Math.round(have.length / skills.length * 100) };
}

function jobCard(j, picked = []) {
  const mine = mySkills();
  const saved   = load('jg_saved', []).includes(j.id);
  const applied = load('jg_applied', []).includes(j.id);
  const m = matchInfo(j);
  const skills = j.skills || [];

  const skillTags = skills.slice(0, 6).map(s => {
    const cls = picked.some(p => p.toLowerCase() === String(s).toLowerCase()) ? 'pick' : mine.includes(String(s).toLowerCase()) ? 'have' : '';
    return `<span class="tag ${cls}">${esc(s)}</span>`;
  }).join('');

  const fit = mine.length && skills.length
    ? `<p class="fit">You match ${m.have.length} of ${skills.length} skills. ${m.miss.length ? 'Learn: ' + esc(m.miss.slice(0, 4).join(', ')) + '.' : 'Full match.'}</p>`
    : '';

  const safeUrl = j.url && SEC.safeExternalUrl ? SEC.safeExternalUrl(j.url) : (j.url && /^https:\/\//i.test(j.url) ? j.url : null);
  const sourceBadge = safeUrl ? `<span class="tag live">Live · Remotive</span>` : '';
  const payTag = j.pay ? `<span class="tag">${esc(j.pay)}</span>` : '';
  const applyBtn = j.url
    ? (safeUrl
        ? `<a class="btn" href="${esc(safeUrl)}" target="_blank" rel="noopener noreferrer" data-ext-apply="${esc(j.id)}">View &amp; apply ↗</a>`
        : `<button class="btn" type="button" disabled title="Blocked unapproved external link">Link blocked</button>`)
    : `<button class="btn" type="button" data-apply="${esc(j.id)}" ${applied ? 'disabled' : ''}>${applied ? 'Applied' : 'Apply'}</button>`;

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
        <button class="btn ghost" type="button" data-save="${esc(j.id)}" aria-pressed="${saved}">${saved ? 'Saved' : 'Save'}</button>
      </div>
    </article>`;
}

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
    b.setAttribute('aria-pressed', 'false');
    toast('Removed from saved');
  } else {
    list.push(id);
    b.textContent = 'Saved';
    b.setAttribute('aria-pressed', 'true');
    toast('Job saved');
    log('Saved ' + job.title);
  }
  save(key, list);
});


/* =========================================================
   5. SCORE HELPERS
   ========================================================= */

const FIELDS = { name: 'Full name', email: 'Email', phone: 'Phone', college: 'College', branch: 'Branch', role: 'Target role', skills: 'Skills', about: 'About you' };

const filled = p => Object.keys(FIELDS).filter(k => p[k] && p[k].length);

const profilePct = () => Math.round(filled(load('jg_profile', {})).length / 8 * 100);

function resumePct() {
  const r = load('jg_resume', {});
  const has = e => Object.values(e || {}).some(v => String(v).trim());
  const basics = ['name', 'email', 'phone', 'summary', 'skills'].filter(k => r[k] && String(r[k]).trim()).length;
  const lists  = ['education', 'projects'].filter(k => Array.isArray(r[k]) && r[k].some(has)).length;
  const links  = (r.github || r.linkedin) ? 1 : 0;
  return Math.round((basics + lists + links) / 8 * 100);
}

const avg = list => list.length ? Math.round(list.reduce((s, x) => s + (Number(x.score) || 0), 0) / list.length) : 0;

const readiness = () => Math.round((profilePct() + resumePct() + avg(load('jg_tests', [])) + avg(load('jg_interviews', []))) / 4);

function setHeaderMe() {
  const name  = load('jg_profile', {}).name || load('jg_user', {}).name || '';
  const rawPhoto = load('jg_photo', '');
  const safePhoto = (SEC.isSafeDataImageUrl ? SEC.isSafeDataImageUrl(rawPhoto) : /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(rawPhoto)) ? rawPhoto : '';
  const av = $('.top .avatar'), nm = $('.top .uname');
  if (av) {
    av.innerHTML = safePhoto
      ? `<img src="${esc(safePhoto)}" alt="">`
      : esc((name[0] || 'J').toUpperCase());
  }
  if (nm) nm.textContent = name || 'Your name';
}


/* =========================================================
   6. AUTH & SESSION HELPERS (Salted SHA-256)
   ========================================================= */

function randomHex(byteLen = 16) {
  const arr = new Uint8Array(byteLen);
  crypto.getRandomValues(arr);
  return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

function getSession() {
  const s = load('jg_session', false);
  if (s === true) {
    const u = load('jg_user', {});
    return { active: true, email: u.email || '' };
  }
  if (s && typeof s === 'object' && s.active === true) return s;
  return null;
}

function getSessionEmail() {
  const s = getSession();
  return s ? s.email : '';
}


/* =========================================================
   7. PAGE SETUP
   ========================================================= */

const page = document.body.dataset.page;
const session = getSession();
const loggedIn = Boolean(session);

if (page === 'home') {

  if (loggedIn) {
    const navLogin = $('#navLogin');
    if (navLogin) navLogin.hidden = true;
    $$('.start').forEach(a => { a.textContent = 'Open dashboard'; a.href = 'dashboard.html'; });
  }

} else if (page === 'login') {

  if (loggedIn) location.replace('dashboard.html');

  let mode = 'login';
  const copy = {
    login:  ['Welcome back',         'Log in to pick up where you left off.', 'Log in'],
    signup: ['Make your first wish', 'Create a free account in 20 seconds.',  'Create account']
  };

  $$('.tabs button').forEach(b => b.onclick = () => {
    mode = b.dataset.mode;
    $$('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('#nameRow').hidden = mode === 'login';
    [$('#title').textContent, $('#sub').textContent, $('#go').textContent] = copy[mode];
    $('#err').textContent = '';
  });

  if (new URLSearchParams(location.search).get('mode') === 'signup') $('[data-mode="signup"]').click();

  $('#show').onchange = e => { $('#pass').type = e.target.checked ? 'text' : 'password'; };

  $('#form').onsubmit = async e => {
    e.preventDefault();
    const err = $('#err');
    const email = $('#email').value.trim().toLowerCase();
    const pass = $('#pass').value;
    const name = $('#name').value.trim();
    const user = load('jg_user', null);

    if (!/^\S+@\S+\.\S+$/.test(email)) { err.textContent = 'Enter a valid email address.'; return; }

    if (mode === 'signup') {
      if (!name || name.length > 80) { err.textContent = 'Enter a valid name (up to 80 characters).'; return; }
      if (pass.length < 6 || pass.length > 128) { err.textContent = 'Password needs 6 to 128 characters.'; return; }

      const salt = randomHex(16);
      const passHash = await hashPassword(pass, salt);
      save('jg_user', { name, email, salt, passHash });
      save('jg_profile', { name, email });
    } else if (!user) {
      err.textContent = 'No account yet. Choose Sign up first.';
      return;
    } else if (user.email !== email) {
      err.textContent = 'Email or password is wrong.';
      return;
    } else {
      // Verify salted SHA-256 hash; migrate legacy plaintext records securely on login
      if (user.passHash && user.salt) {
        const candidate = await hashPassword(pass, user.salt);
        if (candidate !== user.passHash) {
          err.textContent = 'Email or password is wrong.';
          return;
        }
      } else if (user.pass === pass) {
        const salt = randomHex(16);
        const passHash = await hashPassword(pass, salt);
        save('jg_user', { name: user.name, email: user.email, salt, passHash });
      } else {
        err.textContent = 'Email or password is wrong.';
        return;
      }
    }

    save('jg_session', { active: true, email, issuedAt: Date.now() });
    location.href = 'dashboard.html';
  };

} else if (!loggedIn) {

  location.replace('login.html');

} else {

  const links = [
    ['dashboard', 'Dashboard'],
    ['jobs',      'Find jobs'],
    ['resume',    'Resume builder'],
    ['tests',     'Skill tests'],
    ['interview', 'Mock interview'],
    ['profile',   'My profile']
  ];

  document.body.insertAdjacentHTML('afterbegin', `
    <aside class="side" aria-label="Main navigation">
      <a href="index.html" class="logo"><img src="LOGO1.png" alt="JobGenie home" width="1536" height="1024" decoding="async"></a>
      ${links.map(([p, t]) => `<a href="${p}.html" class="${p === page ? 'on' : ''}">${esc(t)}</a>`).join('')}
      <button class="out" type="button" id="logout">Log out</button>
    </aside>
    <div class="shade" aria-hidden="true"></div>`);

  const main = $('main');
  main.insertAdjacentHTML('afterbegin', `
    <header class="top">
      <button class="menu" type="button" aria-label="Open menu" aria-expanded="false">☰</button>
      <div class="ttl"><h1>${esc(main.dataset.title || '')}</h1><p>${esc(main.dataset.sub || '')}</p></div>
      <button class="theme" type="button" id="theme" aria-label="Switch between light and dark mode">◐</button>
      <a href="profile.html" class="me" title="My profile"><span class="avatar"></span><span class="uname"></span></a>
    </header>`);
  setHeaderMe();

  const menuBtn = $('.menu');
  const closeNav = () => {
    document.body.classList.remove('nav');
    menuBtn.setAttribute('aria-expanded', 'false');
  };
  menuBtn.onclick = () => {
    const open = document.body.classList.toggle('nav');
    menuBtn.setAttribute('aria-expanded', String(open));
  };
  $('.shade').onclick = closeNav;
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('nav')) closeNav();
  });
  $('#theme').onclick = toggleTheme;
  $('#logout').onclick = () => { save('jg_session', false); location.href = 'index.html'; };
}


/* =========================================================
   8. SCROLL ANIMATION
   ========================================================= */

if ('IntersectionObserver' in window) {
  const watcher = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); watcher.unobserve(e.target); }
  }), { threshold: .12 });
  $$('.reveal').forEach(el => watcher.observe(el));
} else {
  $$('.reveal').forEach(el => el.classList.add('in'));
}
