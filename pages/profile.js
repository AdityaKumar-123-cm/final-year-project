/* =========================================================
   PROFILE SCRIPT
   Applies controls: 06 (upload size & magic bytes), 16 (confirm reset), 18, 20
   ========================================================= */

(() => {
  const ids = ['name', 'email', 'phone', 'college', 'branch', 'role', 'about'];
  const p = load('jg_profile', {});
  let skills = Array.isArray(p.skills) ? p.skills : [];

  ids.forEach(k => { $('#' + k).value = p[k] || ''; });
  $('#skillList').innerHTML = ALL_SKILLS.map(s => `<option value="${esc(s)}">`).join('');

  const read = () => {
    const o = { skills: skills.slice(0, 30) };
    ids.forEach(k => {
      const limit = k === 'about' ? SEC.LIMITS.profileAbout : 120;
      o[k] = $('#' + k).value.trim().slice(0, limit);
    });
    return o;
  };

  function update() {
    const done = filled(read());
    const pct = Math.round(done.length / 8 * 100);
    const left = Object.keys(FIELDS).filter(k => !done.includes(k)).map(k => FIELDS[k].toLowerCase());

    $('#pct').textContent = pct + '%';
    $('#bar').style.width = pct + '%';
    $('#missing').textContent = left.length ? 'Still to add: ' + left.join(', ') + '.' : 'Nothing missing. Nice work.';

    $('#chips').innerHTML = skills.map((s, k) =>
      `<button type="button" class="chip" data-i="${k}" aria-label="Remove ${esc(s)}">${esc(s)} ×</button>`).join('');
  }

  $('#skill').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const v = e.target.value.trim().slice(0, 40);
    if (skills.length >= 30) return toast('Maximum 30 skills allowed.');
    if (v && !skills.some(s => s.toLowerCase() === v.toLowerCase())) skills.push(v);
    e.target.value = '';
    update();
  });

  $('#chips').onclick = e => {
    const c = e.target.closest('.chip');
    if (c) { skills.splice(+c.dataset.i, 1); update(); }
  };

  $('#form').addEventListener('input', update);

  /* ---------- Profile photo (Control 06: size + MIME + magic bytes) ---------- */
  const showPhoto = () => {
    const rawPhoto = load('jg_photo', '');
    const safePhoto = SEC.isSafeDataImageUrl(rawPhoto) ? rawPhoto : '';
    const letter = (p.name || load('jg_user', {}).name || 'J')[0].toUpperCase();
    $('#photoPreview').innerHTML = safePhoto
      ? `<img src="${esc(safePhoto)}" alt="Your profile photo">`
      : esc(letter);
    setHeaderMe();
  };

  $('#pick').onclick = () => $('#photo').click();

  $('#photo').onchange = async e => {
    const input = e.target;
    const file = input.files[0];
    if (!file) return;

    const check = await SEC.validateImageFile(file);
    if (!check.ok) {
      logSecurity('upload_rejected', 'invalid_file');
      input.value = '';
      return toast(check.reason);
    }

    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        if (img.naturalWidth > SEC.LIMITS.maxImageDimension || img.naturalHeight > SEC.LIMITS.maxImageDimension) {
          toast('Image dimensions exceed the maximum allowed size.');
          return;
        }
        const size = Math.min(img.naturalWidth, img.naturalHeight);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 240;
        canvas.getContext('2d').drawImage(
          img,
          (img.naturalWidth - size) / 2,
          (img.naturalHeight - size) / 2,
          size,
          size,
          0, 0, 240, 240
        );
        save('jg_photo', canvas.toDataURL('image/jpeg', 0.85));
        showPhoto();
        toast('Photo updated');
      } finally {
        URL.revokeObjectURL(objUrl);
        input.value = '';
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      input.value = '';
      toast('Could not decode image file.');
    };
    img.src = objUrl;
  };

  $('#removePhoto').onclick = () => {
    localStorage.removeItem('jg_photo');
    showPhoto();
    toast('Photo removed');
  };

  $('#form').onsubmit = e => {
    e.preventDefault();
    save('jg_profile', read());
    log('Updated profile');
    setHeaderMe();
    toast('Profile saved');
  };

  /* ---------- Control 16: Explicit single-use confirmation modal for reset ---------- */
  const modal = $('#resetModal');
  let resetTokenUsed = false;

  const closeModal = () => { modal.hidden = true; };
  $('#reset').onclick = () => {
    resetTokenUsed = false;
    modal.hidden = false;
    $('#cancelReset').focus();
  };
  $('#cancelReset').onclick = closeModal;
  modal.onclick = e => { if (e.target === modal) closeModal(); };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  $('#confirmReset').onclick = () => {
    if (resetTokenUsed) return;
    resetTokenUsed = true;
    localStorage.clear();
    location.href = 'index.html';
  };

  update();
  showPhoto();
})();
