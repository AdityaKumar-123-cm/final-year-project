/* =========================================================
   HOMEPAGE SCRIPT
   ========================================================= */

(() => {
  const nav = $('.hnav');
  if (nav) {
    addEventListener('scroll', () => nav.classList.toggle('stuck', scrollY > 10), { passive: true });
  }

  const demoSkills = ['HTML', 'CSS', 'JavaScript', 'React', 'Python', 'SQL', 'Java', 'Git'];
  let picked = [];

  $('#demoChips').innerHTML = demoSkills.map(s => `<button type="button" class="chip">${esc(s)}</button>`).join('');

  $('#demoChips').onclick = e => {
    if (!e.target.matches('.chip')) return;
    const s = e.target.textContent;
    picked = picked.includes(s) ? picked.filter(x => x !== s) : [...picked, s];
    e.target.classList.toggle('on');
    drawDemo();
  };

  function drawDemo() {
    const box = $('#demoResults');

    if (!picked.length) {
      box.innerHTML = '<p style="color:#c4d8e8">Pick a skill to see matching roles.</p>';
      return;
    }

    const best = JOBS
      .map(j => ({ j, n: j.skills.filter(s => picked.includes(s)).length }))
      .filter(x => x.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 3);

    box.innerHTML = best.map(({ j, n }) => {
      const pct = Math.round(n / j.skills.length * 100);
      return `
        <div class="demo-row">
          <div><b>${esc(j.title)}</b><br><small>${esc(j.company)}</small></div>
          <div><div class="meter"><i data-w="${pct}"></i></div><small>${pct}% match</small></div>
        </div>`;
    }).join('') || '<p style="color:#c4d8e8">No roles use those skills yet. Try another one.</p>';

    grow(box);
  }

  drawDemo();
})();
