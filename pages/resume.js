/* =========================================================
   RESUME BUILDER SCRIPT
   ========================================================= */

(() => {
  const BASICS = [
    ['name',     'Full name'],
    ['title',    'Target role',  '', 'Software Developer'],
    ['email',    'Email'],
    ['phone',    'Phone'],
    ['location', 'City'],
    ['github',   'GitHub link',   '', 'github.com/username'],
    ['linkedin', 'LinkedIn link', '', 'linkedin.com/in/username'],
    ['summary',  'Summary', 'area', 'Two or three lines on who you are and the role you want']
  ];

  const SECTIONS = {
    education: { label: 'Education', empty: 'Add your degree and school.', fields: [
      ['degree', 'Degree'], ['school', 'College or school'], ['year', 'Years'], ['score', 'CGPA or percentage']
    ]},
    projects: { label: 'Projects', empty: 'Add at least two projects. They matter a lot for freshers.', fields: [
      ['title', 'Project name'], ['tech', 'Tech used'], ['link', 'Link'], ['points', 'What you did (one point per line)', 'area']
    ]},
    experience: { label: 'Experience and internships', empty: 'No experience yet? Skip this, or add an internship or club role.', fields: [
      ['role', 'Role'], ['company', 'Company'], ['dates', 'Dates'], ['points', 'What you did (one point per line)', 'area']
    ]},
    extras: { label: 'Certificates and achievements', empty: 'Add a certificate, award or contest result.', fields: [
      ['text', 'Achievement']
    ]}
  };

  const TEMPLATES = ['modern', 'classic', 'minimal'];
  const COLORS = ['#123d5b', '#16a37f', '#7a3ff2', '#d64550', '#1b1b1b'];

  const prof = load('jg_profile', {});

  const start = {
    name: prof.name || '', title: prof.role || '', email: prof.email || '', phone: prof.phone || '',
    location: '', github: '', linkedin: '', summary: prof.about || '',
    skills: (prof.skills || []).join(', '),
    template: 'modern', color: COLORS[0],
    education: (prof.college || prof.branch) ? [{ degree: prof.branch || '', school: prof.college || '' }] : [{}],
    projects: [{}], experience: [], extras: []
  };

  const d = { ...start, ...load('jg_resume', {}) };
  if (!TEMPLATES.includes(d.template)) d.template = 'modern';
  if (!COLORS.includes(d.color)) d.color = COLORS[0];
  Object.keys(SECTIONS).forEach(k => { if (!Array.isArray(d[k])) d[k] = start[k]; });
  if (typeof d.skills !== 'string') d.skills = start.skills;

  const has = e => Object.values(e || {}).some(v => String(v).trim());

  function buildBasics() {
    $('#basics').innerHTML = BASICS.map(([k, label, type, ph]) => `
      <div class="${type ? 'full' : ''}">
        <label for="${esc(k)}">${esc(label)}</label>
        ${type === 'area'
          ? `<textarea id="${esc(k)}" data-basic="${esc(k)}" rows="3" maxlength="${SEC.LIMITS.resumeArea}" placeholder="${esc(ph || '')}">${esc(d[k])}</textarea>`
          : `<input id="${esc(k)}" data-basic="${esc(k)}" maxlength="${SEC.LIMITS.resumeField}" value="${esc(d[k])}" placeholder="${esc(ph || '')}">`}
      </div>`).join('');
  }

  function buildBlocks() {
    $('#blocks').innerHTML = Object.entries(SECTIONS).map(([key, s]) => `
      <section class="card">
        <div class="head"><h3>${esc(s.label)}</h3><button type="button" class="chip" data-add="${esc(key)}">+ Add</button></div>

        ${d[key].map((entry, i) => `
          <div class="entry">
            <button type="button" class="x" data-del="${esc(key)}" data-i="${i}" aria-label="Remove this entry">×</button>
            ${s.fields.map(([f, label, type]) => `
              <label>${esc(label)}</label>
              ${type === 'area'
                ? `<textarea rows="3" maxlength="${SEC.LIMITS.resumeArea}" data-sec="${esc(key)}" data-i="${i}" data-f="${esc(f)}">${esc(entry[f] || '')}</textarea>`
                : `<input maxlength="${SEC.LIMITS.resumeField}" data-sec="${esc(key)}" data-i="${i}" data-f="${esc(f)}" value="${esc(entry[f] || '')}">`}
            `).join('')}
          </div>`).join('') || `<p class="mute">${esc(s.empty)}</p>`}
      </section>`).join('');
  }

  function buildStyle() {
    $('#swatches').innerHTML = COLORS.map(c => `<button type="button" class="swatch" data-color="${esc(c)}" style="background:${esc(c)}" aria-label="Colour ${esc(c)}"></button>`).join('');
    markStyle();
  }

  function markStyle() {
    $$('[data-tpl]').forEach(b => b.classList.toggle('on', b.dataset.tpl === d.template));
    $$('[data-color]').forEach(b => b.classList.toggle('on', b.dataset.color === d.color));
  }

  let saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => save('jg_resume', d), 180);
  }

  function draw(immediateSave = false) {
    if (immediateSave) save('jg_resume', d);
    else scheduleSave();

    const safeTpl = TEMPLATES.includes(d.template) ? d.template : 'modern';
    const safeColor = COLORS.includes(d.color) ? d.color : COLORS[0];

    const paper = $('#paper');
    paper.className = 'paper ' + safeTpl;
    paper.style.setProperty('--accent', safeColor);

    const sec   = (title, html) => html ? `<h3>${esc(title)}</h3>${html}` : '';
    const list  = (key, fn) => d[key].filter(has).map(fn).join('');
    const line  = (a, b, bold) => (a || b) ? `<div class="line">${bold ? '<b>' : '<span>'}${esc(a || '')}${bold ? '</b>' : '</span>'}<span>${esc(b || '')}</span></div>` : '';
    const bullets = t => {
      const li = (t || '').split('\n').filter(x => x.trim()).map(x => `<li>${esc(x.replace(/^[-•*]\s*/, ''))}</li>`).join('');
      return li ? `<ul>${li}</ul>` : '';
    };

    const skills  = d.skills.split(',').map(s => s.trim()).filter(Boolean);
    const contact = [d.email, d.phone, d.location].filter(Boolean).map(esc).join('  |  ');
    const links   = [d.github, d.linkedin].filter(Boolean).map(esc).join('  |  ');

    paper.innerHTML = `
      <div class="rhead">
        <h2>${esc(d.name) || 'Your name'}</h2>
        ${d.title ? `<p class="role">${esc(d.title)}</p>` : ''}
        <p class="contact">${contact}</p>
        ${links ? `<p class="contact">${links}</p>` : ''}
      </div>

      ${sec('Summary', d.summary.trim() && `<p>${esc(d.summary)}</p>`)}
      ${sec('Education', list('education', e => `<div class="item">${line(e.degree, e.year, true)}${line(e.school, e.score)}</div>`))}
      ${sec('Skills', skills.length && `<p>${skills.map(esc).join(', ')}</p>`)}
      ${sec('Projects', list('projects', e => `<div class="item">${line(e.title, e.link, true)}${e.tech ? `<i>${esc(e.tech)}</i>` : ''}${bullets(e.points)}</div>`))}
      ${sec('Experience', list('experience', e => `<div class="item">${line(e.role, e.dates, true)}${e.company ? `<i>${esc(e.company)}</i>` : ''}${bullets(e.points)}</div>`))}
      ${sec('Certificates and achievements', d.extras.filter(has).length && `<ul>${list('extras', e => `<li>${esc(e.text || '')}</li>`)}</ul>`)}
    `;

    checkStrength();
  }

  function checkStrength() {
    const words   = t => t.split(/\s+/).filter(Boolean).length;
    const bullets = [...d.projects, ...d.experience].map(e => e.points || '').join(' ');

    const rules = [
      [d.name && d.email && d.phone,                              'Add your name, email and phone number.'],
      [d.title,                                                   'Add the role you are targeting.'],
      [words(d.summary) >= 20 && words(d.summary) <= 70,          'Write a summary of 20 to 70 words.'],
      [d.skills.split(',').filter(s => s.trim()).length >= 5,     'List at least 5 skills.'],
      [d.education.some(has),                                     'Add your education.'],
      [d.projects.filter(has).length >= 2,                        'Add at least 2 projects.'],
      [/\d/.test(bullets),                                        'Put a number in a bullet point (users, speed, percent).'],
      [d.github || d.linkedin,                                    'Add your GitHub or LinkedIn link.']
    ];

    const pct = Math.round(rules.filter(r => r[0]).length / rules.length * 100);
    const todo = rules.filter(r => !r[0]).slice(0, 4);

    $('#strengthPct').textContent = pct + '%';
    $('#strengthBar').style.width = pct + '%';
    $('#tips').innerHTML = todo.length
      ? todo.map(r => `<small class="tip">• ${esc(r[1])}</small>`).join('')
      : '<small class="tip">Looks strong. Save it as a PDF.</small>';
  }

  $('#editor').addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.basic)    d[t.dataset.basic] = t.value;
    else if (t.dataset.sec) d[t.dataset.sec][t.dataset.i][t.dataset.f] = t.value;
    else if (t.id === 'skills') d.skills = t.value;
    else return;
    draw(false);
  });

  $('#editor').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;

    if (b.dataset.add && SECTIONS[b.dataset.add]) {
      if (d[b.dataset.add].length >= 12) return toast('Maximum 12 entries per section.');
      d[b.dataset.add].push({});
      buildBlocks();
    } else if (b.dataset.del && SECTIONS[b.dataset.del]) {
      d[b.dataset.del].splice(+b.dataset.i, 1);
      buildBlocks();
    } else if (b.dataset.tpl && TEMPLATES.includes(b.dataset.tpl)) {
      d.template = b.dataset.tpl;
    } else if (b.dataset.color && COLORS.includes(b.dataset.color)) {
      d.color = b.dataset.color;
    } else return;

    markStyle();
    draw(true);
  });

  $('#useSkills').onclick = () => {
    d.skills = (prof.skills || []).join(', ');
    $('#skills').value = d.skills;
    if (!d.skills) toast('Your profile has no skills yet.');
    draw(true);
  };

  $('#print').onclick = () => {
    save('jg_resume', d);
    log('Saved resume as PDF');
    window.print();
  };

  $('.switch').onclick = e => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    $$('.switch .chip').forEach(c => c.classList.toggle('on', c === b));
    document.body.classList.toggle('vp', b.dataset.view === 'preview');
    scrollTo(0, 0);
  };

  buildBasics();
  buildBlocks();
  buildStyle();
  $('#skills').value = d.skills;
  draw(true);
})();
