/* =========================================================
   FIND JOBS & AI JOB ADVISOR SCRIPT
   Applies controls: 03, 04, 05, 07, 08, 13, 14, 17, 18, 19, 20, 21, 22, 23
   ========================================================= */

(() => {
  const FILTERS = ['All', 'Internship', 'Full-time', 'Remote', 'Saved'];
  const SOURCES = ['All sources', 'Curated', 'Live web'];
  let type = 'All';
  let source = 'All sources';
  let picked = [];
  let liveJobs = [];
  let aiKeywords = [];
  let activeController = null;

  const rateLimiter = SEC.createRateLimiter({ maxRequests: 8, windowMs: 60000, minCooldownMs: 1200 });
  const SESSION_CANARY = SEC.createCanary();

  const SYNONYMS = {
    frontend:  ['html', 'css', 'javascript', 'react', 'frontend', 'ui', 'typescript'],
    backend:   ['node.js', 'python', 'java', 'sql', 'rest apis', 'docker', 'backend', 'django', 'spring boot'],
    fullstack: ['react', 'node.js', 'javascript', 'mongodb', 'sql', 'full stack'],
    data:      ['python', 'sql', 'excel', 'statistics', 'data', 'analytics'],
    cloud:     ['aws', 'linux', 'docker', 'networking', 'cloud'],
    android:   ['android', 'kotlin', 'java'],
    qa:        ['selenium', 'qa', 'testing', 'java', 'sql'],
    fresher:   ['internship', 'intern', 'junior', 'entry', 'associate'],
    intern:    ['internship', 'intern', 'junior'],
    ai:        ['python', 'data', 'machine learning', 'statistics']
  };

  $('#filters').innerHTML    = FILTERS.map(x => `<button type="button" class="chip ${x === type ? 'on' : ''}">${esc(x)}</button>`).join('');
  $('#sources').innerHTML    = SOURCES.map(x => `<button type="button" class="chip ${x === source ? 'on' : ''}">${esc(x)}</button>`).join('');
  $('#skillChips').innerHTML = ALL_SKILLS.map(s => `<button type="button" class="chip">${esc(s)}</button>`).join('');

  /* ---------- Fetch live jobs safely (Controls 14, 17, 19, 22, 23) ---------- */
  async function fetchLiveJobs(searchQuery) {
    const qCheck = SEC.validateSearchQuery(searchQuery);
    if (!qCheck.ok) {
      logSecurity('prompt_injection_search', 'blocked_live_fetch');
      return { ok: false, jobs: [], error: qCheck.reason };
    }

    const quota = rateLimiter.tryAcquire();
    if (!quota.ok) {
      logSecurity('rate_limit_jobs', 'throttled');
      return { ok: false, jobs: [], error: `Too many live searches. Try again in ${quota.retryAfterSec}s.` };
    }

    const url = 'https://remotive.com/api/remote-jobs?limit=24&search=' + encodeURIComponent(qCheck.value);
    if (!SEC.isApprovedApiUrl(url)) {
      logSecurity('unapproved_api_host', 'blocked');
      return { ok: false, jobs: [], error: 'Unapproved API destination blocked.' };
    }

    // Control 22: Cancel any previous in-flight request and enforce timeout
    if (activeController) activeController.abort();
    activeController = new AbortController();
    const ctrl = activeController;
    const timer = setTimeout(() => ctrl.abort(), SEC.LIMITS.fetchTimeoutMs);

    try {
      const res = await fetch(url, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const validated = SEC.validateRemotivePayload(data);
      if (!validated.ok) {
        return { ok: false, jobs: [], error: validated.reason };
      }
      cacheLiveJobs(validated.jobs);
      return { ok: true, jobs: validated.jobs };
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { ok: false, jobs: [], error: 'Request timed out or superseded.' };
      }
      return { ok: false, jobs: [], error: err && err.message ? err.message : 'Network unavailable' };
    } finally {
      clearTimeout(timer);
      if (activeController === ctrl) activeController = null;
    }
  }

  /* ---------- Client-side AI prompt analyzer (Controls 03, 04, 07, 20) ---------- */
  function analyzePrompt(prompt) {
    const profile = load('jg_profile', {});
    const cleanPrompt = SEC.sanitizeRetrievedText(prompt, SEC.LIMITS.aiPrompt);
    const raw = cleanPrompt.toLowerCase();
    const words = raw.split(/[^a-z0-9.+#]+/).filter(w => w.length > 1);
    const expanded = new Set();

    words.forEach(w => {
      if (SYNONYMS[w]) SYNONYMS[w].forEach(s => expanded.add(s));
      else if (!['find', 'me', 'jobs', 'job', 'for', 'my', 'role', 'roles', 'with', 'the', 'and', 'match', 'profile', 'skills', 'show', 'best'].includes(w)) {
        expanded.add(w);
      }
    });

    if (raw.includes('profile') || !expanded.size) {
      (profile.skills || []).forEach(s => expanded.add(String(s).toLowerCase()));
      if (profile.role) String(profile.role).toLowerCase().split(/\s+/).forEach(w => {
        if (SYNONYMS[w]) SYNONYMS[w].forEach(s => expanded.add(s));
      });
    }

    const matchedChips = ALL_SKILLS.filter(s =>
      expanded.has(s.toLowerCase()) || (raw.includes('profile') && mySkills().includes(s.toLowerCase()))
    );

    const ignore = new Set(['find', 'jobs', 'job', 'match', 'profile', 'skills', 'remote', 'roles', 'role', 'with', 'best', 'for', 'my', 'the', 'and', 'fresher']);
    const specific = words.filter(w => !ignore.has(w) && w.length > 2);
    const searchTerm = specific.find(w => !['html', 'css', 'git'].includes(w)) || matchedChips.find(s => !['HTML', 'CSS', 'Git'].includes(s)) || specific[0] || matchedChips[0] || 'developer';

    return {
      cleanPrompt,
      expanded: [...expanded].slice(0, 12),
      matchedChips,
      searchTerm: searchTerm.slice(0, 40),
      wantsRemote: raw.includes('remote'),
      wantsIntern: raw.includes('intern') || raw.includes('fresher')
    };
  }

  function buildBoardLinks(query, profile) {
    const safeQ = SEC.sanitizeRetrievedText(query, 60);
    const q = encodeURIComponent([safeQ, ...(profile.skills || []).slice(0, 2)].filter(Boolean).join(' ') || 'software developer fresher');
    const candidates = [
      ['LinkedIn Jobs ↗',   `https://www.linkedin.com/jobs/search/?keywords=${q}`],
      ['Indeed ↗',          `https://www.indeed.com/jobs?q=${q}`],
      ['Internshala ↗',     `https://internshala.com/internships/keywords-${encodeURIComponent(safeQ || 'software')}/`],
      ['Wellfound ↗',       `https://wellfound.com/jobs`],
      ['Remotive Remote ↗', `https://remotive.com/remote-jobs/software-dev`]
    ];
    return candidates
      .map(([name, href]) => [name, SEC.safeExternalUrl(href, SEC.ALLOWED_JOB_HOSTS)])
      .filter(([, safeHref]) => Boolean(safeHref))
      .map(([name, safeHref]) => `<a href="${esc(safeHref)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`)
      .join('');
  }

  async function runAdvisor(promptText) {
    const lenCheck = SEC.enforceInputLength(promptText, SEC.LIMITS.aiPrompt, 'Prompt');
    if (!lenCheck.ok) {
      toast(lenCheck.reason);
      return;
    }

    const btn = $('#aiGo');
    const reply = $('#aiReply');
    const profile = load('jg_profile', {});

    // Control 07: Screen user prompt for injection / script payloads
    const screening = SEC.screenPromptInjection(promptText);
    const info = analyzePrompt(promptText);

    // Control 03 & 04: Build role-separated, XML-delimited context
    SEC.buildStructuredAdvisorRequest({
      systemRules: 'Match user skills and role intent against allowlisted job sources.',
      userPrompt: info.cleanPrompt,
      retrievedContext: (profile.skills || []).join(', '),
      canary: SESSION_CANARY
    });

    aiKeywords = info.expanded;
    if (info.matchedChips.length) {
      picked = info.matchedChips;
      $$('#skillChips .chip').forEach(c => c.classList.toggle('on', picked.includes(c.textContent)));
    }
    if (info.wantsRemote) {
      type = 'Remote';
      $$('#filters .chip').forEach(c => c.classList.toggle('on', c.textContent === type));
    }

    // Control 07: On flagged input, reduce capability by skipping external live fetch
    if (screening.flagged) {
      logSecurity('prompt_injection_flagged', 'reduced_capability');
      liveJobs = [];
      draw();
      reply.hidden = false;
      reply.className = 'ai-reply warn';
      reply.innerHTML = `<p><b>Security notice:</b> Unusual instruction-style text was detected, so live external fetching was disabled for this request. Showing curated local JobGenie roles only.</p>`;
      return;
    }

    reply.className = 'ai-reply';
    btn.disabled = true;
    btn.textContent = 'Searching...';
    reply.hidden = false;
    reply.innerHTML = `<p><b>JobGenie AI:</b> Analyzing "${esc(info.cleanPrompt || 'your profile')}" and checking live remote openings...</p>`;

    const live = await fetchLiveJobs(info.searchTerm);
    liveJobs = live.jobs;

    btn.disabled = false;
    btn.textContent = 'Ask JobGenie';
    draw();

    const topSkillGap = [...new Set(JOBS.flatMap(j => matchInfo(j).miss))].slice(0, 3);
    const liveNote = live.ok
      ? `Found ${liveJobs.length} live remote roles from Remotive for "${info.searchTerm}".`
      : `Live web search is unavailable right now (${live.error}), so results show curated JobGenie roles.`;
    const gapNote = topSkillGap.length
      ? ` Tip: adding ${topSkillGap.join(', ')} to your skillset unlocks higher matches.`
      : '';

    // Control 08 & 21: Check canary before rendering & enforce output size bound
    const rawSummary = `${liveNote}${gapNote}`.slice(0, SEC.LIMITS.aiOutputMax);
    const canaryCheck = SEC.checkCanary(rawSummary, SESSION_CANARY);
    if (canaryCheck.leaked) {
      logSecurity('canary_detected', 'withheld');
      reply.className = 'ai-reply warn';
      reply.innerHTML = `<p><b>JobGenie AI:</b> ${esc(canaryCheck.output)}</p>`;
      return;
    }

    reply.innerHTML = `
      <p><b>JobGenie AI recommendation:</b> ${esc(canaryCheck.output)}</p>
      <p class="mute" style="margin-top:6px;font-size:.88rem">Search signals: ${aiKeywords.length ? esc(aiKeywords.slice(0, 8).join(', ')) : 'general software roles'}. Open direct searches below:</p>
      <div class="ai-links">${buildBoardLinks(info.searchTerm, profile)}</div>`;
  }

  /* ---------- Score & render jobs ---------- */
  function relevanceScore(j) {
    const text = (j.title + ' ' + j.company + ' ' + j.type + ' ' + (j.skills || []).join(' ')).toLowerCase();
    const skillHits = (j.skills || []).filter(s => picked.some(p => p.toLowerCase() === String(s).toLowerCase())).length;
    const aiHits = aiKeywords.filter(k => text.includes(k)).length;
    return skillHits * 3 + aiHits * 2 + matchInfo(j).pct / 100;
  }

  function draw() {
    const q = $('#q').value.slice(0, SEC.LIMITS.searchQuery).toLowerCase();
    const saved = load('jg_saved', []);
    const cachedSaved = [...LIVE_JOBS.values()].filter(j => saved.includes(j.id) && !liveJobs.some(x => x.id === j.id));

    let pool = [];
    if (source !== 'Live web') pool = pool.concat(JOBS);
    if (source !== 'Curated')  pool = pool.concat(liveJobs, type === 'Saved' ? cachedSaved : []);

    const hits = j => (j.skills || []).filter(s => picked.some(p => p.toLowerCase() === String(s).toLowerCase())).length;

    const list = pool
      .filter(j =>
        (type === 'All' || j.type === type || (type === 'Remote' && /remote|worldwide|anywhere/i.test(j.loc)) || (type === 'Saved' && saved.includes(j.id))) &&
        (j.title + j.company + j.loc + (j.skills || []).join(' ')).toLowerCase().includes(q) &&
        (!picked.length || hits(j) > 0 || aiKeywords.some(k => (j.title + ' ' + (j.skills || []).join(' ')).toLowerCase().includes(k))))
      .sort((a, b) => relevanceScore(b) - relevanceScore(a));

    const liveVisible = list.filter(j => j.live).length;
    $('#count').textContent = list.length + (list.length === 1 ? ' role' : ' roles') + (liveVisible ? ` (${liveVisible} live web, ${list.length - liveVisible} curated)` : '');
    $('#list').innerHTML = list.length
      ? list.map(j => jobCard(j, picked)).join('')
      : '<p class="mute">No roles match. Try clearing a filter or asking JobGenie AI above.</p>';
  }

  /* ---------- Clicks & debounced input ---------- */
  $('#aiForm').onsubmit = e => {
    e.preventDefault();
    runAdvisor($('#aiPrompt').value.trim() || 'Match roles to my profile skills');
  };

  $('#aiPrompts').onclick = e => {
    const b = e.target.closest('[data-ask]');
    if (!b) return;
    $('#aiPrompt').value = b.dataset.ask;
    runAdvisor(b.dataset.ask);
  };

  $('#filters').onclick = e => {
    if (!e.target.matches('.chip')) return;
    type = e.target.textContent;
    $$('#filters .chip').forEach(c => c.classList.toggle('on', c === e.target));
    draw();
  };

  $('#sources').onclick = e => {
    if (!e.target.matches('.chip')) return;
    source = e.target.textContent;
    $$('#sources .chip').forEach(c => c.classList.toggle('on', c === e.target));
    draw();
  };

  $('#skillChips').onclick = e => {
    if (!e.target.matches('.chip')) return;
    const s = e.target.textContent;
    picked = picked.includes(s) ? picked.filter(x => x !== s) : [...picked, s];
    e.target.classList.toggle('on');
    draw();
  };

  $('#useMine').onclick = () => {
    const mine = mySkills();
    picked = ALL_SKILLS.filter(s => mine.includes(s.toLowerCase()));
    $$('#skillChips .chip').forEach(c => c.classList.toggle('on', picked.includes(c.textContent)));
    if (!picked.length) toast('No profile skills match these jobs yet. Add some on your profile.');
    draw();
  };

  $('#clear').onclick = () => {
    picked = [];
    aiKeywords = [];
    $$('#skillChips .chip').forEach(c => c.classList.remove('on'));
    draw();
  };

  let searchTimer = null;
  $('#q').oninput = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(draw, 100);
  };

  document.addEventListener('click', e => { if (e.target.closest('[data-save]') && type === 'Saved') draw(); });

  draw();
})();
