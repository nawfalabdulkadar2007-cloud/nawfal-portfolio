import { resolveBucketUrl } from './supabase-client.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_CERT_PDF_BYTES = 15 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|webp)$/i;

function sanitizeFileName(name) {
  return String(name || 'file').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
}

function isBucketPath(val) {
  return Boolean(val) && !/^https?:\/\//i.test(val) && !val.startsWith('assets/');
}

function setStatus(el, msg, isError = false) {
  if (!el) return;
  el.textContent = msg || '';
  el.classList.toggle('is-error', Boolean(isError));
}

function parseCommaList(str) {
  return String(str || '').split(',').map((s) => s.trim()).filter(Boolean);
}

async function swapOrder(supabase, table, list, idx, dir) {
  const targetIdx = idx + dir;
  if (targetIdx < 0 || targetIdx >= list.length) return false;
  const a = list[idx];
  const b = list[targetIdx];
  const aOrder = a.display_order ?? (idx + 1);
  const bOrder = b.display_order ?? (targetIdx + 1);
  const nextA = aOrder === bOrder ? targetIdx + 1 : bOrder;
  const nextB = aOrder === bOrder ? idx + 1 : aOrder;

  const [r1, r2] = await Promise.all([
    supabase.from(table).update({ display_order: nextA }).eq('id', a.id),
    supabase.from(table).update({ display_order: nextB }).eq('id', b.id)
  ]);
  if (r1.error) throw new Error(r1.error.message);
  if (r2.error) throw new Error(r2.error.message);
  return true;
}

/* ==========================================================================
   1. ABOUT ME EDITOR (`about_content`)
   ========================================================================== */
export function initAboutEditor(supabase) {
  const listEl = document.getElementById('aboutList');
  const form = document.getElementById('aboutForm');
  const titleIn = document.getElementById('aboutTitle');
  const contentIn = document.getElementById('aboutContent');
  const pubIn = document.getElementById('aboutPublished');
  const saveBtn = document.getElementById('aboutSaveBtn');
  const cancelBtn = document.getElementById('aboutCancelBtn');
  const formHeading = document.getElementById('aboutFormHeading');
  const statusEl = document.getElementById('aboutStatus');

  let rows = [];
  let editingId = null;

  function resetForm() {
    editingId = null;
    formHeading.textContent = 'Add About Block';
    saveBtn.textContent = 'Add Block';
    cancelBtn.hidden = true;
    titleIn.value = '';
    contentIn.value = '';
    pubIn.checked = true;
  }

  function renderList() {
    listEl.innerHTML = '';
    if (!rows.length) {
      listEl.innerHTML = '<p class="cms-empty">No About Me blocks in database yet. Add one below (public site uses static fallback until published).</p>';
      return;
    }
    rows.forEach((row, idx) => {
      const card = document.createElement('div');
      card.className = 'cms-item';
      card.innerHTML = `
        <div class="cms-item-main">
          <div class="cms-item-head">
            <span class="cms-order">#${idx + 1}</span>
            <strong class="cms-item-title"></strong>
            <span class="publish-pill ${row.is_published ? '' : 'is-draft'}">${row.is_published ? 'Published' : 'Draft'}</span>
          </div>
          <p class="cms-item-sub"></p>
        </div>
        <div class="cms-item-actions">
          <button type="button" class="btn-mini" data-act="up" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn-mini" data-act="down" ${idx === rows.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn-mini" data-act="toggle">${row.is_published ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="btn-mini" data-act="edit">Edit</button>
          <button type="button" class="btn-mini is-danger" data-act="delete">Delete</button>
        </div>
      `;
      card.querySelector('.cms-item-title').textContent = row.title || '(Untitled block)';
      card.querySelector('.cms-item-sub').textContent = (row.content || '').slice(0, 140) + ((row.content || '').length > 140 ? '…' : '');

      card.querySelector('[data-act="up"]').addEventListener('click', () => handleReorder(idx, -1));
      card.querySelector('[data-act="down"]').addEventListener('click', () => handleReorder(idx, 1));
      card.querySelector('[data-act="toggle"]').addEventListener('click', () => handleTogglePublish(row));
      card.querySelector('[data-act="edit"]').addEventListener('click', () => {
        editingId = row.id;
        formHeading.textContent = 'Edit About Block';
        saveBtn.textContent = 'Save Changes';
        cancelBtn.hidden = false;
        titleIn.value = row.title || '';
        contentIn.value = row.content || '';
        pubIn.checked = Boolean(row.is_published);
        setStatus(statusEl, '');
        titleIn.focus();
      });
      card.querySelector('[data-act="delete"]').addEventListener('click', () => handleDelete(row));
      listEl.appendChild(card);
    });
  }

  async function load() {
    setStatus(statusEl, 'Loading About Me blocks…');
    const { data, error } = await supabase.from('about_content').select('*').order('display_order', { ascending: true });
    if (error) {
      setStatus(statusEl, 'Failed to load about_content: ' + error.message, true);
      return;
    }
    rows = data || [];
    renderList();
    setStatus(statusEl, '');
  }

  async function handleReorder(idx, dir) {
    try {
      setStatus(statusEl, 'Reordering…');
      await swapOrder(supabase, 'about_content', rows, idx, dir);
      await load();
      setStatus(statusEl, 'Order updated.');
    } catch (err) {
      setStatus(statusEl, 'Reorder failed: ' + err.message, true);
    }
  }

  async function handleTogglePublish(row) {
    const { error } = await supabase.from('about_content').update({ is_published: !row.is_published }).eq('id', row.id);
    if (error) {
      setStatus(statusEl, 'Update failed: ' + error.message, true);
      return;
    }
    await load();
    setStatus(statusEl, row.is_published ? 'Block unpublished.' : 'Block published.');
  }

  async function handleDelete(row) {
    if (!window.confirm(`Delete About block "${row.title || 'Untitled'}"?`)) return;
    const { error } = await supabase.from('about_content').delete().eq('id', row.id);
    if (error) {
      setStatus(statusEl, 'Delete failed: ' + error.message, true);
      return;
    }
    if (editingId === row.id) resetForm();
    await load();
    setStatus(statusEl, 'About block deleted.');
  }

  cancelBtn.addEventListener('click', () => { resetForm(); setStatus(statusEl, ''); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = titleIn.value.trim();
    const content = contentIn.value.trim();
    if (!content) {
      setStatus(statusEl, 'Content text is required.', true);
      return;
    }
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
    try {
      if (editingId !== null) {
        const { error } = await supabase.from('about_content').update({
          title,
          content,
          is_published: pubIn.checked
        }).eq('id', editingId);
        if (error) throw new Error(error.message);
        setStatus(statusEl, 'About block updated.');
      } else {
        const nextOrder = rows.length ? Math.max(...rows.map((r) => r.display_order || 0)) + 1 : 1;
        const { error } = await supabase.from('about_content').insert([{
          title,
          content,
          display_order: nextOrder,
          is_published: pubIn.checked
        }]);
        if (error) throw new Error(error.message);
        setStatus(statusEl, 'About block added.');
      }
      resetForm();
      await load();
    } catch (err) {
      setStatus(statusEl, 'Save failed: ' + err.message, true);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = editingId !== null ? 'Save Changes' : 'Add Block';
    }
  });

  return { load };
}

/* ==========================================================================
   2. TECHNICAL STACK EDITOR (`skills`)
   ========================================================================== */
export const SKILL_ICON_SVGS = {
  python: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c-2.8 0-4 1.2-4 3v2h5v1H6.5C4.6 9 3 10.4 3 12.5S4.6 16 6.5 16H8v-2.2c0-1.5 1.2-2.8 2.8-2.8h4.4c1.3 0 2.3-1 2.3-2.3V6c0-1.8-1.5-3-5.5-3z"/><path d="M12 21c2.8 0 4-1.2 4-3v-2h-5v-1h6.5c1.9 0 3.5-1.4 3.5-3.5S19.4 8 17.5 8H16v2.2c0 1.5-1.2 2.8-2.8 2.8H8.8C7.5 13 6.5 14 6.5 15.3V18c0 1.8 1.5 3 5.5 3z"/><circle cx="9.8" cy="5.8" r="0.8" fill="currentColor"/><circle cx="14.2" cy="18.2" r="0.8" fill="currentColor"/></svg>',
  linux: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v3M4.2 16.5l2.6-1.5M19.8 16.5l-2.6-1.5"/><circle cx="12" cy="4.5" r="1" fill="currentColor"/><circle cx="5.5" cy="15.7" r="1" fill="currentColor"/><circle cx="18.5" cy="15.7" r="1" fill="currentColor"/></svg>',
  bash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7.5 9.5L11 12l-3.5 2.5"/><path d="M13 14.5h3.5"/></svg>',
  git: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="10" r="2.2"/><path d="M6 8.2v7.6M8.2 6h4.6a3 3 0 0 1 3 3v.8"/></svg>',
  ssh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10l2.5 2L7 14"/><path d="M12 14h5"/><circle cx="18" cy="8" r="0.8" fill="currentColor"/></svg>',
  github: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.3 9a3.5 3.5 0 0 1 .7 6.93H7z"/></svg>',
  docker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h14c-.4 3.5-2.8 6-7 6s-6.7-2.5-7-6z"/><path d="M6 10h3v3H6zM10 10h3v3h-3zM10 7h3v3h-3zM14 10h3v3h-3z"/></svg>',
  database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/></svg>',
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>'
};

export function initSkillsEditor(supabase) {
  const listEl = document.getElementById('skillsList');
  const form = document.getElementById('skillForm');
  const nameIn = document.getElementById('skillName');
  const catIn = document.getElementById('skillCategory');
  const iconIn = document.getElementById('skillIconKey');
  const iconPreview = document.getElementById('skillIconPreview');
  const pubIn = document.getElementById('skillPublished');
  const saveBtn = document.getElementById('skillSaveBtn');
  const cancelBtn = document.getElementById('skillCancelBtn');
  const formHeading = document.getElementById('skillFormHeading');
  const statusEl = document.getElementById('skillsStatus');

  let rows = [];
  let editingId = null;

  function updatePreview() {
    iconPreview.innerHTML = SKILL_ICON_SVGS[iconIn.value] || SKILL_ICON_SVGS.code;
  }

  function resetForm() {
    editingId = null;
    formHeading.textContent = 'Add Skill';
    saveBtn.textContent = 'Add Skill';
    cancelBtn.hidden = true;
    nameIn.value = '';
    catIn.value = '';
    iconIn.value = 'code';
    pubIn.checked = true;
    updatePreview();
  }

  function renderList() {
    listEl.innerHTML = '';
    if (!rows.length) {
      listEl.innerHTML = '<p class="cms-empty">No skills in database yet. Add skills below (public site displays static 6-skill fallback until published).</p>';
      return;
    }
    rows.forEach((row, idx) => {
      const card = document.createElement('div');
      card.className = 'cms-item';
      card.innerHTML = `
        <div class="cms-item-main" style="display:flex;align-items:center;gap:0.85rem;">
          <span class="cms-mini-icon" aria-hidden="true"></span>
          <div>
            <div class="cms-item-head">
              <span class="cms-order">#${idx + 1}</span>
              <strong class="cms-item-title"></strong>
              <span class="publish-pill ${row.is_published ? '' : 'is-draft'}">${row.is_published ? 'Published' : 'Draft'}</span>
            </div>
            <p class="cms-item-sub"></p>
          </div>
        </div>
        <div class="cms-item-actions">
          <button type="button" class="btn-mini" data-act="up" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn-mini" data-act="down" ${idx === rows.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn-mini" data-act="toggle">${row.is_published ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="btn-mini" data-act="edit">Edit</button>
          <button type="button" class="btn-mini is-danger" data-act="delete">Delete</button>
        </div>
      `;
      card.querySelector('.cms-mini-icon').innerHTML = SKILL_ICON_SVGS[row.icon_key] || SKILL_ICON_SVGS.code;
      card.querySelector('.cms-item-title').textContent = row.name;
      card.querySelector('.cms-item-sub').textContent = (row.category || 'Uncategorized') + ' · icon: ' + (row.icon_key || 'code');

      card.querySelector('[data-act="up"]').addEventListener('click', () => handleReorder(idx, -1));
      card.querySelector('[data-act="down"]').addEventListener('click', () => handleReorder(idx, 1));
      card.querySelector('[data-act="toggle"]').addEventListener('click', () => handleTogglePublish(row));
      card.querySelector('[data-act="edit"]').addEventListener('click', () => {
        editingId = row.id;
        formHeading.textContent = 'Edit Skill';
        saveBtn.textContent = 'Save Changes';
        cancelBtn.hidden = false;
        nameIn.value = row.name || '';
        catIn.value = row.category || '';
        iconIn.value = SKILL_ICON_SVGS[row.icon_key] ? row.icon_key : 'code';
        pubIn.checked = Boolean(row.is_published);
        updatePreview();
        setStatus(statusEl, '');
        nameIn.focus();
      });
      card.querySelector('[data-act="delete"]').addEventListener('click', () => handleDelete(row));
      listEl.appendChild(card);
    });
  }

  async function load() {
    setStatus(statusEl, 'Loading skills…');
    const { data, error } = await supabase.from('skills').select('*').order('display_order', { ascending: true });
    if (error) {
      setStatus(statusEl, 'Failed to load skills: ' + error.message, true);
      return;
    }
    rows = data || [];
    renderList();
    setStatus(statusEl, '');
  }

  async function handleReorder(idx, dir) {
    try {
      setStatus(statusEl, 'Reordering…');
      await swapOrder(supabase, 'skills', rows, idx, dir);
      await load();
      setStatus(statusEl, 'Order updated.');
    } catch (err) {
      setStatus(statusEl, 'Reorder failed: ' + err.message, true);
    }
  }

  async function handleTogglePublish(row) {
    const { error } = await supabase.from('skills').update({ is_published: !row.is_published }).eq('id', row.id);
    if (error) {
      setStatus(statusEl, 'Update failed: ' + error.message, true);
      return;
    }
    await load();
    setStatus(statusEl, row.is_published ? 'Skill unpublished.' : 'Skill published.');
  }

  async function handleDelete(row) {
    if (!window.confirm(`Delete skill "${row.name}"?`)) return;
    const { error } = await supabase.from('skills').delete().eq('id', row.id);
    if (error) {
      setStatus(statusEl, 'Delete failed: ' + error.message, true);
      return;
    }
    if (editingId === row.id) resetForm();
    await load();
    setStatus(statusEl, 'Skill deleted.');
  }

  iconIn.addEventListener('change', updatePreview);
  cancelBtn.addEventListener('click', () => { resetForm(); setStatus(statusEl, ''); });
  updatePreview();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = nameIn.value.trim();
    if (!name) {
      setStatus(statusEl, 'Skill name is required.', true);
      return;
    }
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
    try {
      const payload = {
        name,
        category: catIn.value.trim() || null,
        icon_key: iconIn.value || 'code',
        is_published: pubIn.checked
      };
      if (editingId !== null) {
        const { error } = await supabase.from('skills').update(payload).eq('id', editingId);
        if (error) throw new Error(error.message);
        setStatus(statusEl, 'Skill updated.');
      } else {
        payload.display_order = rows.length ? Math.max(...rows.map((r) => r.display_order || 0)) + 1 : 1;
        const { error } = await supabase.from('skills').insert([payload]);
        if (error) throw new Error(error.message);
        setStatus(statusEl, 'Skill added.');
      }
      resetForm();
      await load();
    } catch (err) {
      setStatus(statusEl, 'Save failed: ' + err.message, true);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = editingId !== null ? 'Save Changes' : 'Add Skill';
    }
  });

  return { load };
}

/* ==========================================================================
   3. PROJECTS EDITOR (`projects` + `project_images` + `project-images`)
   ========================================================================== */
export function initProjectsEditor(supabase) {
  const listEl = document.getElementById('projectsList');
  const form = document.getElementById('projectForm');
  const titleIn = document.getElementById('projTitle');
  const descIn = document.getElementById('projDesc');
  const techIn = document.getElementById('projTech');
  const tagsIn = document.getElementById('projTags');
  const githubIn = document.getElementById('projGithub');
  const liveIn = document.getElementById('projLive');
  const pubIn = document.getElementById('projPublished');
  const saveBtn = document.getElementById('projSaveBtn');
  const cancelBtn = document.getElementById('projCancelBtn');
  const formHeading = document.getElementById('projFormHeading');
  const statusEl = document.getElementById('projectsStatus');

  const imgsPanel = document.getElementById('projImagesPanel');
  const imgsList = document.getElementById('projImagesList');
  const imgFileIn = document.getElementById('projImageFile');
  const imgAltIn = document.getElementById('projImageAlt');
  const imgUploadBtn = document.getElementById('projImageUploadBtn');
  const imgPreviewWrap = document.getElementById('projPendingPreview');

  let projects = [];
  let images = [];
  let editingId = null;
  let pendingUrls = [];

  function clearPendingPreviews() {
    pendingUrls.forEach((u) => URL.revokeObjectURL(u));
    pendingUrls = [];
    imgPreviewWrap.innerHTML = '';
  }

  function resetForm() {
    editingId = null;
    formHeading.textContent = 'Add Project';
    saveBtn.textContent = 'Add Project';
    cancelBtn.hidden = true;
    titleIn.value = '';
    descIn.value = '';
    techIn.value = '';
    tagsIn.value = '';
    githubIn.value = '';
    liveIn.value = '';
    pubIn.checked = true;
    imgsPanel.hidden = true;
    imgFileIn.value = '';
    imgAltIn.value = '';
    clearPendingPreviews();
  }

  function renderProjectImages() {
    if (editingId === null) {
      imgsPanel.hidden = true;
      return;
    }
    imgsPanel.hidden = false;
    const projImgs = images.filter((im) => im.project_id === editingId);
    imgsList.innerHTML = '';
    if (!projImgs.length) {
      imgsList.innerHTML = '<p class="cms-empty">No screenshots uploaded for this project yet.</p>';
      return;
    }
    projImgs.forEach((im, idx) => {
      const url = resolveBucketUrl(supabase, 'project-images', im.image_path, '');
      const item = document.createElement('div');
      item.className = 'cms-shot-row';
      item.innerHTML = `
        <img class="cms-shot-thumb" src="${url}" alt="">
        <div class="cms-shot-info">
          <strong class="cms-shot-alt"></strong>
          <span class="cms-shot-path"></span>
        </div>
        <div class="cms-item-actions">
          <button type="button" class="btn-mini" data-act="up" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn-mini" data-act="down" ${idx === projImgs.length - 1 ? 'disabled' : ''}>↓</button>
          <label class="btn-mini" style="cursor:pointer;">Replace<input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" hidden></label>
          <button type="button" class="btn-mini is-danger" data-act="del">Remove</button>
        </div>
      `;
      item.querySelector('.cms-shot-alt').textContent = im.alt_text || 'Screenshot #' + (idx + 1);
      item.querySelector('.cms-shot-path').textContent = im.image_path;

      item.querySelector('[data-act="up"]').addEventListener('click', () => handleReorderImage(projImgs, idx, -1));
      item.querySelector('[data-act="down"]').addEventListener('click', () => handleReorderImage(projImgs, idx, 1));
      item.querySelector('input[type="file"]').addEventListener('change', (ev) => handleReplaceImage(im, ev.target));
      item.querySelector('[data-act="del"]').addEventListener('click', () => handleRemoveImage(im));
      imgsList.appendChild(item);
    });
  }

  function renderProjectsList() {
    listEl.innerHTML = '';
    if (!projects.length) {
      listEl.innerHTML = '<p class="cms-empty">No projects in database yet. Add one below (public site shows HazardIQ fallback until published).</p>';
      return;
    }
    projects.forEach((proj, idx) => {
      const count = images.filter((im) => im.project_id === proj.id).length;
      const card = document.createElement('div');
      card.className = 'cms-item';
      card.innerHTML = `
        <div class="cms-item-main">
          <div class="cms-item-head">
            <span class="cms-order">#${idx + 1}</span>
            <strong class="cms-item-title"></strong>
            <span class="publish-pill ${proj.is_published ? '' : 'is-draft'}">${proj.is_published ? 'Published' : 'Draft'}</span>
          </div>
          <p class="cms-item-sub"></p>
        </div>
        <div class="cms-item-actions">
          <button type="button" class="btn-mini" data-act="up" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn-mini" data-act="down" ${idx === projects.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn-mini" data-act="toggle">${proj.is_published ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="btn-mini" data-act="edit">Edit &amp; Photos</button>
          <button type="button" class="btn-mini is-danger" data-act="delete">Delete</button>
        </div>
      `;
      card.querySelector('.cms-item-title').textContent = proj.title;
      card.querySelector('.cms-item-sub').textContent = `${count} screenshot${count === 1 ? '' : 's'} · ${(proj.technologies || []).join(', ') || 'No technologies'}`;

      card.querySelector('[data-act="up"]').addEventListener('click', () => handleReorderProject(idx, -1));
      card.querySelector('[data-act="down"]').addEventListener('click', () => handleReorderProject(idx, 1));
      card.querySelector('[data-act="toggle"]').addEventListener('click', () => handleTogglePublish(proj));
      card.querySelector('[data-act="edit"]').addEventListener('click', () => {
        editingId = proj.id;
        formHeading.textContent = 'Edit Project: ' + proj.title;
        saveBtn.textContent = 'Save Project';
        cancelBtn.hidden = false;
        titleIn.value = proj.title || '';
        descIn.value = proj.description || '';
        techIn.value = (proj.technologies || []).join(', ');
        tagsIn.value = (proj.tags || []).join(', ');
        githubIn.value = proj.github_url || '';
        liveIn.value = proj.live_url || '';
        pubIn.checked = Boolean(proj.is_published);
        renderProjectImages();
        setStatus(statusEl, '');
        titleIn.focus();
      });
      card.querySelector('[data-act="delete"]').addEventListener('click', () => handleDeleteProject(proj));
      listEl.appendChild(card);
    });
  }

  async function load() {
    setStatus(statusEl, 'Loading projects…');
    const [pRes, iRes] = await Promise.all([
      supabase.from('projects').select('*').order('display_order', { ascending: true }),
      supabase.from('project_images').select('*').order('display_order', { ascending: true })
    ]);
    if (pRes.error) {
      setStatus(statusEl, 'Failed to load projects: ' + pRes.error.message, true);
      return;
    }
    if (iRes.error) {
      setStatus(statusEl, 'Failed to load project_images: ' + iRes.error.message, true);
      return;
    }
    projects = pRes.data || [];
    images = iRes.data || [];
    renderProjectsList();
    renderProjectImages();
    setStatus(statusEl, '');
  }

  async function handleReorderProject(idx, dir) {
    try {
      await swapOrder(supabase, 'projects', projects, idx, dir);
      await load();
      setStatus(statusEl, 'Project order updated.');
    } catch (err) {
      setStatus(statusEl, 'Reorder failed: ' + err.message, true);
    }
  }

  async function handleReorderImage(projImgs, idx, dir) {
    try {
      await swapOrder(supabase, 'project_images', projImgs, idx, dir);
      await load();
      setStatus(statusEl, 'Screenshot order updated.');
    } catch (err) {
      setStatus(statusEl, 'Screenshot reorder failed: ' + err.message, true);
    }
  }

  async function handleTogglePublish(proj) {
    const { error } = await supabase.from('projects').update({ is_published: !proj.is_published }).eq('id', proj.id);
    if (error) {
      setStatus(statusEl, 'Update failed: ' + error.message, true);
      return;
    }
    await load();
    setStatus(statusEl, proj.is_published ? 'Project unpublished.' : 'Project published.');
  }

  async function handleDeleteProject(proj) {
    if (!window.confirm(`Delete project "${proj.title}" and all its screenshots?`)) return;
    const projImgs = images.filter((im) => im.project_id === proj.id);
    const pathsToRemove = projImgs.map((im) => im.image_path).filter(isBucketPath);

    try {
      if (projImgs.length) {
        const { error: imgErr } = await supabase.from('project_images').delete().eq('project_id', proj.id);
        if (imgErr) throw new Error(imgErr.message);
      }
      const { error: pErr } = await supabase.from('projects').delete().eq('id', proj.id);
      if (pErr) throw new Error(pErr.message);

      if (pathsToRemove.length) {
        const { error: rmErr } = await supabase.storage.from('project-images').remove(pathsToRemove);
        if (rmErr) console.warn('Project images cleanup warning:', rmErr.message);
      }
      if (editingId === proj.id) resetForm();
      await load();
      setStatus(statusEl, 'Project and its screenshots deleted.');
    } catch (err) {
      setStatus(statusEl, 'Delete failed: ' + err.message, true);
    }
  }

  function validateImageFiles(fileList) {
    const files = Array.from(fileList || []);
    for (const f of files) {
      if (!ALLOWED_IMAGE_TYPES.has(f.type) && !ALLOWED_IMAGE_EXT.test(f.name)) {
        return 'Invalid image format (' + f.name + '). Use JPG, JPEG, PNG, or WEBP.';
      }
      if (f.size > MAX_IMAGE_BYTES) {
        return 'Image "' + f.name + '" exceeds 5 MB limit.';
      }
    }
    return null;
  }

  imgFileIn.addEventListener('change', () => {
    clearPendingPreviews();
    const err = validateImageFiles(imgFileIn.files);
    if (err) {
      setStatus(statusEl, err, true);
      imgFileIn.value = '';
      return;
    }
    Array.from(imgFileIn.files).forEach((f) => {
      const url = URL.createObjectURL(f);
      pendingUrls.push(url);
      const im = document.createElement('img');
      im.src = url;
      im.alt = f.name;
      im.className = 'cms-pending-thumb';
      imgPreviewWrap.appendChild(im);
    });
  });

  imgUploadBtn.addEventListener('click', async () => {
    if (editingId === null) {
      setStatus(statusEl, 'Save the project first before uploading screenshots.', true);
      return;
    }
    const files = Array.from(imgFileIn.files || []);
    if (!files.length) {
      setStatus(statusEl, 'Select one or more screenshot images to upload.', true);
      return;
    }
    const errMsg = validateImageFiles(files);
    if (errMsg) {
      setStatus(statusEl, errMsg, true);
      return;
    }

    imgUploadBtn.disabled = true;
    imgUploadBtn.textContent = 'Uploading…';
    const uploadedPaths = [];
    try {
      const currentProjImgs = images.filter((im) => im.project_id === editingId);
      let nextOrder = currentProjImgs.length ? Math.max(...currentProjImgs.map((im) => im.display_order || 0)) + 1 : 1;
      const altBase = imgAltIn.value.trim() || titleIn.value.trim() || 'Project screenshot';

      const rowsToInsert = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const path = `proj-${editingId}-${Date.now()}-${i}-${sanitizeFileName(f.name)}`;
        const { error: upErr } = await supabase.storage.from('project-images').upload(path, f, {
          cacheControl: '3600',
          upsert: false,
          contentType: f.type || 'image/png'
        });
        if (upErr) throw new Error('Upload failed: ' + upErr.message);
        uploadedPaths.push(path);
        rowsToInsert.push({
          project_id: editingId,
          image_path: path,
          alt_text: files.length > 1 ? `${altBase} (${i + 1})` : altBase,
          display_order: nextOrder++
        });
      }

      const { error: dbErr } = await supabase.from('project_images').insert(rowsToInsert);
      if (dbErr) throw new Error('Database insert failed: ' + dbErr.message);

      imgFileIn.value = '';
      imgAltIn.value = '';
      clearPendingPreviews();
      await load();
      setStatus(statusEl, `${rowsToInsert.length} screenshot${rowsToInsert.length > 1 ? 's' : ''} uploaded.`);
    } catch (err) {
      if (uploadedPaths.length) {
        await supabase.storage.from('project-images').remove(uploadedPaths).catch(() => {});
      }
      setStatus(statusEl, err.message, true);
    } finally {
      imgUploadBtn.disabled = false;
      imgUploadBtn.textContent = 'Upload Screenshots';
    }
  });

  async function handleReplaceImage(im, inputEl) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    const errMsg = validateImageFiles([file]);
    if (errMsg) {
      setStatus(statusEl, errMsg, true);
      inputEl.value = '';
      return;
    }
    const oldPath = im.image_path;
    const newPath = `proj-${im.project_id}-${Date.now()}-${sanitizeFileName(file.name)}`;
    try {
      setStatus(statusEl, 'Replacing screenshot…');
      const { error: upErr } = await supabase.storage.from('project-images').upload(newPath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || 'image/png'
      });
      if (upErr) throw new Error('Upload failed: ' + upErr.message);

      const { error: dbErr } = await supabase.from('project_images').update({ image_path: newPath }).eq('id', im.id);
      if (dbErr) {
        await supabase.storage.from('project-images').remove([newPath]).catch(() => {});
        throw new Error('Database update failed: ' + dbErr.message);
      }

      if (isBucketPath(oldPath) && oldPath !== newPath) {
        await supabase.storage.from('project-images').remove([oldPath]).catch(() => {});
      }
      await load();
      setStatus(statusEl, 'Screenshot replaced.');
    } catch (err) {
      setStatus(statusEl, err.message, true);
    } finally {
      inputEl.value = '';
    }
  }

  async function handleRemoveImage(im) {
    if (!window.confirm('Remove this screenshot?')) return;
    try {
      const { error } = await supabase.from('project_images').delete().eq('id', im.id);
      if (error) throw new Error(error.message);
      if (isBucketPath(im.image_path)) {
        await supabase.storage.from('project-images').remove([im.image_path]).catch(() => {});
      }
      await load();
      setStatus(statusEl, 'Screenshot removed.');
    } catch (err) {
      setStatus(statusEl, 'Remove failed: ' + err.message, true);
    }
  }

  cancelBtn.addEventListener('click', () => { resetForm(); setStatus(statusEl, ''); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = titleIn.value.trim();
    if (!title) {
      setStatus(statusEl, 'Project title is required.', true);
      return;
    }
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
    try {
      const payload = {
        title,
        description: descIn.value.trim() || null,
        technologies: parseCommaList(techIn.value),
        tags: parseCommaList(tagsIn.value),
        github_url: githubIn.value.trim() || null,
        live_url: liveIn.value.trim() || null,
        is_published: pubIn.checked
      };
      if (editingId !== null) {
        const { error } = await supabase.from('projects').update(payload).eq('id', editingId);
        if (error) throw new Error(error.message);
        await load();
        setStatus(statusEl, 'Project updated.');
      } else {
        payload.display_order = projects.length ? Math.max(...projects.map((p) => p.display_order || 0)) + 1 : 1;
        const { data, error } = await supabase.from('projects').insert([payload]).select().single();
        if (error) throw new Error(error.message);
        editingId = data.id;
        formHeading.textContent = 'Edit Project: ' + data.title;
        saveBtn.textContent = 'Save Project';
        cancelBtn.hidden = false;
        await load();
        setStatus(statusEl, 'Project created! You can now upload screenshots below.');
      }
    } catch (err) {
      setStatus(statusEl, 'Save failed: ' + err.message, true);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = editingId !== null ? 'Save Project' : 'Add Project';
    }
  });

  return { load };
}

/* ==========================================================================
   4. CERTIFICATES EDITOR (`certificates` + `certificate-pdfs`)
   ========================================================================== */
export function initCertificatesEditor(supabase) {
  const listEl = document.getElementById('certsList');
  const form = document.getElementById('certForm');
  const titleIn = document.getElementById('certTitle');
  const issuerIn = document.getElementById('certIssuer');
  const dateIn = document.getElementById('certIssueDate');
  const pdfIn = document.getElementById('certPdfFile');
  const pdfNameEl = document.getElementById('certPdfName');
  const currentPdfLink = document.getElementById('certCurrentPdfLink');
  const pubIn = document.getElementById('certPublished');
  const saveBtn = document.getElementById('certSaveBtn');
  const cancelBtn = document.getElementById('certCancelBtn');
  const formHeading = document.getElementById('certFormHeading');
  const statusEl = document.getElementById('certsStatus');

  let rows = [];
  let editingRow = null;

  function resetForm() {
    editingRow = null;
    formHeading.textContent = 'Add Certificate';
    saveBtn.textContent = 'Add Certificate';
    cancelBtn.hidden = true;
    titleIn.value = '';
    issuerIn.value = '';
    dateIn.value = '';
    pdfIn.value = '';
    pdfNameEl.textContent = 'PDF required when adding a new certificate (max 15 MB).';
    currentPdfLink.hidden = true;
    currentPdfLink.href = '#';
    pubIn.checked = true;
  }

  const ALLOWED_CERT_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
  const ALLOWED_CERT_EXT = /\.(pdf|png|jpe?g|webp)$/i;

  function validateCertFile(file) {
    if (!file) return null;
    if (!ALLOWED_CERT_TYPES.has(file.type) && !ALLOWED_CERT_EXT.test(file.name)) {
      return 'Invalid format. Please upload PDF, PNG, JPG, or WEBP.';
    }
    if (file.size > MAX_CERT_PDF_BYTES) {
      return 'Certificate file exceeds the 15 MB limit.';
    }
    return null;
  }

  pdfIn.addEventListener('change', () => {
    setStatus(statusEl, '');
    const file = pdfIn.files && pdfIn.files[0];
    if (!file) {
      pdfNameEl.textContent = editingRow ? 'Leave empty to keep current file.' : 'PDF or image (PNG/JPG/WEBP) required when adding a new certificate (max 15 MB).';
      return;
    }
    const err = validateCertFile(file);
    if (err) {
      setStatus(statusEl, err, true);
      pdfIn.value = '';
      return;
    }
    pdfNameEl.textContent = `Selected: ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`;
  });

  function renderList() {
    listEl.innerHTML = '';
    if (!rows.length) {
      listEl.innerHTML = '<p class="cms-empty">No certificates in database yet. Add one below (public site shows static 3D depot fallback until published).</p>';
      return;
    }
    rows.forEach((row, idx) => {
      const pdfUrl = resolveBucketUrl(supabase, 'certificate-pdfs', row.pdf_path, '#');
      const card = document.createElement('div');
      card.className = 'cms-item';
      card.innerHTML = `
        <div class="cms-item-main">
          <div class="cms-item-head">
            <span class="cms-order">#${idx + 1}</span>
            <strong class="cms-item-title"></strong>
            <span class="publish-pill ${row.is_published ? '' : 'is-draft'}">${row.is_published ? 'Published' : 'Draft'}</span>
          </div>
          <p class="cms-item-sub"></p>
        </div>
        <div class="cms-item-actions">
          <a class="btn-mini" href="${pdfUrl}" target="_blank" rel="noopener">Open File ↗</a>
          <button type="button" class="btn-mini" data-act="up" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn-mini" data-act="down" ${idx === rows.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn-mini" data-act="toggle">${row.is_published ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="btn-mini" data-act="edit">Edit</button>
          <button type="button" class="btn-mini is-danger" data-act="delete">Delete</button>
        </div>
      `;
      card.querySelector('.cms-item-title').textContent = row.title;
      card.querySelector('.cms-item-sub').textContent = `${row.issuer || '—'} · ${row.issue_date || 'No date'} · ${row.pdf_path || ''}`;

      card.querySelector('[data-act="up"]').addEventListener('click', () => handleReorder(idx, -1));
      card.querySelector('[data-act="down"]').addEventListener('click', () => handleReorder(idx, 1));
      card.querySelector('[data-act="toggle"]').addEventListener('click', () => handleTogglePublish(row));
      card.querySelector('[data-act="edit"]').addEventListener('click', () => {
        editingRow = row;
        formHeading.textContent = 'Edit Certificate';
        saveBtn.textContent = 'Save Changes';
        cancelBtn.hidden = false;
        titleIn.value = row.title || '';
        issuerIn.value = row.issuer || '';
        dateIn.value = row.issue_date || '';
        pdfIn.value = '';
        pdfNameEl.textContent = 'Leave empty to keep current PDF (' + row.pdf_path + ').';
        currentPdfLink.href = resolveBucketUrl(supabase, 'certificate-pdfs', row.pdf_path, '#');
        currentPdfLink.hidden = !row.pdf_path;
        pubIn.checked = Boolean(row.is_published);
        setStatus(statusEl, '');
        titleIn.focus();
      });
      card.querySelector('[data-act="delete"]').addEventListener('click', () => handleDelete(row));
      listEl.appendChild(card);
    });
  }

  async function load() {
    setStatus(statusEl, 'Loading certificates…');
    const { data, error } = await supabase.from('certificates').select('*').order('display_order', { ascending: true });
    if (error) {
      setStatus(statusEl, 'Failed to load certificates: ' + error.message, true);
      return;
    }
    rows = data || [];
    renderList();
    setStatus(statusEl, '');
  }

  async function handleReorder(idx, dir) {
    try {
      await swapOrder(supabase, 'certificates', rows, idx, dir);
      await load();
      setStatus(statusEl, 'Certificate order updated.');
    } catch (err) {
      setStatus(statusEl, 'Reorder failed: ' + err.message, true);
    }
  }

  async function handleTogglePublish(row) {
    const { error } = await supabase.from('certificates').update({ is_published: !row.is_published }).eq('id', row.id);
    if (error) {
      setStatus(statusEl, 'Update failed: ' + error.message, true);
      return;
    }
    await load();
    setStatus(statusEl, row.is_published ? 'Certificate unpublished.' : 'Certificate published.');
  }

  async function handleDelete(row) {
    if (!window.confirm(`Delete certificate "${row.title}"?`)) return;
    try {
      const { error } = await supabase.from('certificates').delete().eq('id', row.id);
      if (error) throw new Error(error.message);
      if (isBucketPath(row.pdf_path)) {
        await supabase.storage.from('certificate-pdfs').remove([row.pdf_path]).catch(() => {});
      }
      if (editingRow && editingRow.id === row.id) resetForm();
      await load();
      setStatus(statusEl, 'Certificate deleted.');
    } catch (err) {
      setStatus(statusEl, 'Delete failed: ' + err.message, true);
    }
  }

  cancelBtn.addEventListener('click', () => { resetForm(); setStatus(statusEl, ''); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = titleIn.value.trim();
    const issuer = issuerIn.value.trim();
    const issueDate = dateIn.value.trim();
    const file = pdfIn.files && pdfIn.files[0] ? pdfIn.files[0] : null;

    if (!title || !issuer) {
      setStatus(statusEl, 'Certificate title and issuer are required.', true);
      return;
    }
    if (!editingRow && !file) {
      setStatus(statusEl, 'A certificate file (PDF, PNG, JPG, or WEBP) is required when creating a new certificate.', true);
      return;
    }
    if (file) {
      const err = validateCertFile(file);
      if (err) {
        setStatus(statusEl, err, true);
        return;
      }
    }

    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
    const oldPdfPath = editingRow ? editingRow.pdf_path : '';
    let newPdfPath = null;

    try {
      if (file) {
        const path = `cert-${Date.now()}-${sanitizeFileName(file.name)}`;
        const mime = file.type || (/\.pdf$/i.test(file.name) ? 'application/pdf' : 'image/png');
        const { error: upErr } = await supabase.storage.from('certificate-pdfs').upload(path, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: mime
        });
        if (upErr) throw new Error('File upload failed: ' + upErr.message);
        newPdfPath = path;
      }

      const payload = {
        title,
        issuer,
        issue_date: issueDate || null,
        is_published: pubIn.checked
      };
      if (newPdfPath) payload.pdf_path = newPdfPath;

      if (editingRow) {
        const { error: dbErr } = await supabase.from('certificates').update(payload).eq('id', editingRow.id);
        if (dbErr) throw new Error('Database update failed: ' + dbErr.message);

        if (newPdfPath && isBucketPath(oldPdfPath) && oldPdfPath !== newPdfPath) {
          await supabase.storage.from('certificate-pdfs').remove([oldPdfPath]).catch(() => {});
        }
        setStatus(statusEl, 'Certificate updated.');
      } else {
        payload.pdf_path = newPdfPath;
        payload.display_order = rows.length ? Math.max(...rows.map((r) => r.display_order || 0)) + 1 : 1;
        const { error: dbErr } = await supabase.from('certificates').insert([payload]);
        if (dbErr) throw new Error('Database insert failed: ' + dbErr.message);
        setStatus(statusEl, 'Certificate added.');
      }
      resetForm();
      await load();
    } catch (err) {
      if (newPdfPath) {
        await supabase.storage.from('certificate-pdfs').remove([newPdfPath]).catch(() => {});
      }
      setStatus(statusEl, err.message, true);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = editingRow ? 'Save Changes' : 'Add Certificate';
    }
  });

  return { load };
}

/* ==========================================================================
   5. ACADEMIC JOURNEY EDITOR (`education` + `academic_semesters`)
   ========================================================================== */
export function initEducationEditor(supabase) {
  const stageTabs = Array.from(document.querySelectorAll('#eduStageTabs button'));
  const stageBadge = document.getElementById('eduStageBadge');
  const form = document.getElementById('eduForm');
  const instIn = document.getElementById('eduInstitution');
  const qualIn = document.getElementById('eduQualification');
  const startIn = document.getElementById('eduStartYear');
  const endIn = document.getElementById('eduEndYear');
  const scoreValIn = document.getElementById('eduScoreValue');
  const scoreTypeIn = document.getElementById('eduScoreType');
  const descIn = document.getElementById('eduDescription');
  const orderIn = document.getElementById('eduOrder');
  const pubIn = document.getElementById('eduPublished');
  const saveBtn = document.getElementById('eduSaveBtn');
  const statusEl = document.getElementById('eduStatus');

  const semPanel = document.getElementById('eduSemPanel');
  const semHint = document.getElementById('eduSemHint');
  const semListEl = document.getElementById('semList');
  const semForm = document.getElementById('semForm');
  const semNumIn = document.getElementById('semNumber');
  const semLabelIn = document.getElementById('semLabel');
  const semYearIn = document.getElementById('semAcademicYear');
  const semCgpaIn = document.getElementById('semCgpa');
  const semStatusIn = document.getElementById('semStatusSelect');
  const semPubIn = document.getElementById('semPublished');
  const semSaveBtn = document.getElementById('semSaveBtn');
  const semCancelBtn = document.getElementById('semCancelBtn');
  const semStatusMsg = document.getElementById('semStatusMsg');

  const STAGE_DEFAULTS = {
    schooling: { institution: 'New Crescent Matriculation Higher Secondary School', qualification: 'Secondary School (Class X)', start_year: '2023', end_year: '2023', score_value: '83.8', score_type: '%', description: '', display_order: 1 },
    higher_secondary: { institution: 'Raj Matriculation Higher Secondary School', qualification: 'Higher Secondary (Class XII)', start_year: '2025', end_year: '2025', score_value: '85.5', score_type: '%', description: '', display_order: 2 },
    engineering: { institution: 'J.N.N Institute of Engineering', qualification: 'B.E. Computer Science and Engineering', start_year: '2025', end_year: '2029', score_value: '8.07/10', score_type: 'CGPA', description: '', display_order: 3 }
  };

  let eduRows = [];
  let semRows = [];
  let activeStage = 'engineering';
  let editingSemId = null;

  function getStageRecord(stageKey) {
    return eduRows.find((r) => r.stage === stageKey) || null;
  }

  function renderStageForm() {
    stageTabs.forEach((btn) => {
      const active = btn.dataset.stage === activeStage;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    const rec = getStageRecord(activeStage);
    const def = STAGE_DEFAULTS[activeStage];
    stageBadge.textContent = rec ? 'Saved in Database' : 'Not Yet Added (Save to Create)';
    stageBadge.classList.toggle('is-draft', !rec);

    const src = rec || def;
    instIn.value = src.institution || '';
    qualIn.value = src.qualification || '';
    startIn.value = src.start_year ?? '';
    endIn.value = src.end_year ?? '';
    scoreValIn.value = src.score_value ?? '';
    scoreTypeIn.value = src.score_type || '';
    descIn.value = src.description || '';
    orderIn.value = src.display_order ?? def.display_order;
    pubIn.checked = rec ? Boolean(rec.is_published) : true;

    renderSemestersPanel();
  }

  function resetSemForm() {
    editingSemId = null;
    semSaveBtn.textContent = 'Add Semester';
    semCancelBtn.hidden = true;
    semNumIn.value = semRows.length ? semRows.length + 1 : 1;
    semLabelIn.value = '';
    semYearIn.value = '';
    semCgpaIn.value = '';
    semStatusIn.value = 'completed';
    semPubIn.checked = true;
  }

  function renderSemestersPanel() {
    const isEng = activeStage === 'engineering';
    semPanel.hidden = !isEng;
    if (!isEng) return;

    const engRec = getStageRecord('engineering');
    if (!engRec) {
      semHint.textContent = 'Save the Engineering stage above first to enable semester management.';
      semForm.hidden = true;
      semListEl.innerHTML = '';
      return;
    }

    semHint.textContent = 'Manage individual semesters under Engineering.';
    semForm.hidden = false;

    const engSems = semRows.filter((s) => s.education_id === engRec.id);
    semListEl.innerHTML = '';
    if (!engSems.length) {
      semListEl.innerHTML = '<p class="cms-empty">No semesters added under Engineering yet.</p>';
      return;
    }

    engSems.forEach((sem, idx) => {
      const card = document.createElement('div');
      card.className = 'cms-item';
      card.innerHTML = `
        <div class="cms-item-main">
          <div class="cms-item-head">
            <span class="cms-order">S${String(sem.semester_number).padStart(2, '0')}</span>
            <strong class="cms-item-title"></strong>
            <span class="publish-pill ${sem.is_published ? '' : 'is-draft'}">${sem.is_published ? 'Published' : 'Draft'}</span>
          </div>
          <p class="cms-item-sub"></p>
        </div>
        <div class="cms-item-actions">
          <button type="button" class="btn-mini" data-act="up" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn-mini" data-act="down" ${idx === engSems.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn-mini" data-act="toggle">${sem.is_published ? 'Unpublish' : 'Publish'}</button>
          <button type="button" class="btn-mini" data-act="edit">Edit</button>
          <button type="button" class="btn-mini is-danger" data-act="delete">Delete</button>
        </div>
      `;
      card.querySelector('.cms-item-title').textContent = sem.semester_label || ('Semester ' + String(sem.semester_number).padStart(2, '0'));
      const gpaPart = sem.status === 'current' ? 'CURRENT' : (sem.status === 'upcoming' ? 'UPCOMING' : (sem.cgpa ? 'GPA ' + sem.cgpa : 'Completed'));
      card.querySelector('.cms-item-sub').textContent = `${gpaPart} · ${sem.academic_year || 'No year'} · status: ${sem.status}`;

      card.querySelector('[data-act="up"]').addEventListener('click', () => handleReorderSem(engSems, idx, -1));
      card.querySelector('[data-act="down"]').addEventListener('click', () => handleReorderSem(engSems, idx, 1));
      card.querySelector('[data-act="toggle"]').addEventListener('click', () => handleToggleSemPublish(sem));
      card.querySelector('[data-act="edit"]').addEventListener('click', () => {
        editingSemId = sem.id;
        semSaveBtn.textContent = 'Save Semester';
        semCancelBtn.hidden = false;
        semNumIn.value = sem.semester_number ?? '';
        semLabelIn.value = sem.semester_label || '';
        semYearIn.value = sem.academic_year || '';
        semCgpaIn.value = sem.cgpa ?? '';
        semStatusIn.value = sem.status || 'completed';
        semPubIn.checked = Boolean(sem.is_published);
        setStatus(semStatusMsg, '');
        semLabelIn.focus();
      });
      card.querySelector('[data-act="delete"]').addEventListener('click', () => handleDeleteSem(sem));
      semListEl.appendChild(card);
    });
  }

  async function load() {
    setStatus(statusEl, 'Loading Academic Journey…');
    const [eRes, sRes] = await Promise.all([
      supabase.from('education').select('*').order('display_order', { ascending: true }),
      supabase.from('academic_semesters').select('*').order('display_order', { ascending: true })
    ]);
    if (eRes.error) {
      setStatus(statusEl, 'Failed to load education: ' + eRes.error.message, true);
      return;
    }
    if (sRes.error) {
      setStatus(statusEl, 'Failed to load academic_semesters: ' + sRes.error.message, true);
      return;
    }
    eduRows = eRes.data || [];
    semRows = sRes.data || [];
    renderStageForm();
    setStatus(statusEl, '');
  }

  stageTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeStage = btn.dataset.stage;
      setStatus(statusEl, '');
      setStatus(semStatusMsg, '');
      renderStageForm();
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const institution = instIn.value.trim();
    if (!institution) {
      setStatus(statusEl, 'Institution name is required.', true);
      return;
    }
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
    try {
      const existing = getStageRecord(activeStage);
      const payload = {
        stage: activeStage,
        institution,
        qualification: qualIn.value.trim() || null,
        start_year: startIn.value.trim() || null,
        end_year: endIn.value.trim() || null,
        score_value: scoreValIn.value.trim() || null,
        score_type: scoreTypeIn.value.trim() || null,
        description: descIn.value.trim() || null,
        display_order: Number(orderIn.value) || STAGE_DEFAULTS[activeStage].display_order,
        is_published: pubIn.checked
      };

      if (existing) {
        const { error } = await supabase.from('education').update(payload).eq('id', existing.id);
        if (error) throw new Error(error.message);
        setStatus(statusEl, 'Education stage updated.');
      } else {
        const { error } = await supabase.from('education').insert([payload]);
        if (error) throw new Error(error.message);
        setStatus(statusEl, 'Education stage saved.');
      }
      await load();
    } catch (err) {
      setStatus(statusEl, 'Save failed: ' + err.message, true);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Stage';
    }
  });

  async function handleReorderSem(engSems, idx, dir) {
    try {
      await swapOrder(supabase, 'academic_semesters', engSems, idx, dir);
      await load();
      setStatus(semStatusMsg, 'Semester order updated.');
    } catch (err) {
      setStatus(semStatusMsg, 'Reorder failed: ' + err.message, true);
    }
  }

  async function handleToggleSemPublish(sem) {
    const { error } = await supabase.from('academic_semesters').update({ is_published: !sem.is_published }).eq('id', sem.id);
    if (error) {
      setStatus(semStatusMsg, 'Update failed: ' + error.message, true);
      return;
    }
    await load();
    setStatus(semStatusMsg, sem.is_published ? 'Semester unpublished.' : 'Semester published.');
  }

  async function handleDeleteSem(sem) {
    if (!window.confirm(`Delete "${sem.semester_label || 'Semester ' + sem.semester_number}"?`)) return;
    const { error } = await supabase.from('academic_semesters').delete().eq('id', sem.id);
    if (error) {
      setStatus(semStatusMsg, 'Delete failed: ' + error.message, true);
      return;
    }
    if (editingSemId === sem.id) resetSemForm();
    await load();
    setStatus(semStatusMsg, 'Semester deleted.');
  }

  semCancelBtn.addEventListener('click', () => { resetSemForm(); setStatus(semStatusMsg, ''); });

  semForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const engRec = getStageRecord('engineering');
    if (!engRec) {
      setStatus(semStatusMsg, 'Save Engineering stage first.', true);
      return;
    }
    const semNum = Number(semNumIn.value);
    if (!semNum || semNum < 1) {
      setStatus(semStatusMsg, 'Valid semester number is required.', true);
      return;
    }
    const statusVal = semStatusIn.value;
    if (!['completed', 'current', 'upcoming'].includes(statusVal)) {
      setStatus(semStatusMsg, 'Invalid semester status.', true);
      return;
    }

    semSaveBtn.disabled = true;
    semSaveBtn.textContent = 'Saving…';
    try {
      const payload = {
        education_id: engRec.id,
        semester_number: semNum,
        semester_label: semLabelIn.value.trim() || ('Semester ' + String(semNum).padStart(2, '0')),
        academic_year: semYearIn.value.trim() || null,
        cgpa: semCgpaIn.value.trim() ? semCgpaIn.value.trim() : null,
        status: statusVal,
        is_published: semPubIn.checked
      };

      if (editingSemId !== null) {
        const { error } = await supabase.from('academic_semesters').update(payload).eq('id', editingSemId);
        if (error) throw new Error(error.message);
        setStatus(semStatusMsg, 'Semester updated.');
      } else {
        const engSems = semRows.filter((s) => s.education_id === engRec.id);
        payload.display_order = engSems.length ? Math.max(...engSems.map((s) => s.display_order || 0)) + 1 : semNum;
        const { error } = await supabase.from('academic_semesters').insert([payload]);
        if (error) throw new Error(error.message);
        setStatus(semStatusMsg, 'Semester added.');
      }
      resetSemForm();
      await load();
    } catch (err) {
      setStatus(semStatusMsg, 'Save failed: ' + err.message, true);
    } finally {
      semSaveBtn.disabled = false;
      semSaveBtn.textContent = editingSemId !== null ? 'Save Semester' : 'Add Semester';
    }
  });

  return { load };
}
