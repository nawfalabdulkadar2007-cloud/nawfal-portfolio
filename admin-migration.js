// Safe, idempotent one-time migration from static index.html portfolio content into Supabase.
// Uses only the authenticated admin Supabase client (never a service-role key).
// Never deletes existing records and never overwrites existing user edits.

const STATIC_SNAPSHOT = {
  hero: {
    full_name: 'Nawfal Abdul Kadar F',
    role: 'Aspiring DevOps and Cloud Engineer',
    tagline: 'Building a foundation in systems, automation and cloud technologies.',
    profileAssetPath: 'assets/images/hero-portrait.png',
    profileStorageName: 'migrated-hero-portrait.png',
    profileMime: 'image/png',
    resumeAssetPath: 'assets/docs/Nawfal-Resume.pdf',
    resumeStorageName: 'migrated-nawfal-resume.pdf',
    resumeMime: 'application/pdf'
  },
  about: {
    subtitle: 'Grounded in fundamentals, building toward the cloud.',
    content: [
      'Aspiring DevOps and Cloud Engineer, currently a second-year Computer Science student with a strong foundation in Python, Linux, and version control. Builds lightweight, dependency-free command-line tools to practice automation and systems thinking.',
      'Continuously strengthens technical skills through structured self-learning and hands-on projects, with a keen interest in cloud platforms, automation, and DevOps workflows — eager to apply and grow these skills through a hands-on internship. My goal is to develop strong technical skills and build a career in DevOps and Cloud Engineering.'
    ].join('\n\n')
  },
  skills: [
    { name: 'Python', category: 'Languages', icon_key: 'python', display_order: 1 },
    { name: 'Linux (Ubuntu)', category: 'Operating Systems', icon_key: 'linux', display_order: 2 },
    { name: 'Bash', category: 'Shell & Scripting', icon_key: 'bash', display_order: 3 },
    { name: 'Git', category: 'Version Control', icon_key: 'git', display_order: 4 },
    { name: 'PuTTY / SSH', category: 'Remote & Networking', icon_key: 'ssh', display_order: 5 },
    { name: 'GitHub', category: 'Version Control', icon_key: 'github', display_order: 6 }
  ],
  projects: [
    {
      title: 'HazardIQ',
      description: 'An AI and GIS-based disaster-risk mapping and decision-support concept focused on identifying disaster-prone areas, understanding population vulnerability, and supporting disaster preparedness and response. Key capabilities: Disaster-risk visualization and mapping; Population vulnerability analysis; Identification of high-risk locations; Disaster preparedness and response support.',
      technologies: ['Python', 'AI', 'GIS', 'Decision Support'],
      tags: ['Team Project', 'Disaster Risk Mapping'],
      github_url: null,
      live_url: null,
      display_order: 1,
      images: [
        {
          assetPath: 'assets/images/projects/hazardiq-01.png',
          storageName: 'migrated-hazardiq-01.png',
          alt_text: 'Command Console',
          display_order: 1
        },
        {
          assetPath: 'assets/images/projects/hazardiq-02.png',
          storageName: 'migrated-hazardiq-02.png',
          alt_text: 'Risk Map',
          display_order: 2
        }
      ]
    }
  ],
  certificates: [
    {
      title: 'Cloud Computing Internship',
      issuer: 'Codec Technologies Pvt. Ltd.',
      issue_date: '2026-09-11',
      assetPath: 'assets/certificates/codec-technologies.png',
      storageName: 'migrated-codec-technologies.png',
      mime: 'image/png',
      display_order: 1
    },
    {
      title: 'The Joy of Computing using Python',
      issuer: 'NPTEL',
      issue_date: '2026-10-31',
      assetPath: 'assets/certificates/nptel-joy-of-computing.png',
      storageName: 'migrated-nptel-joy-of-computing.png',
      mime: 'image/png',
      display_order: 2
    },
    {
      title: 'Complete Guide to Python Data Structures & Algorithms',
      issuer: 'Udemy · Logic Labs',
      issue_date: '2026-06-10',
      assetPath: 'assets/certificates/udemy-python-dsa.png',
      storageName: 'migrated-udemy-python-dsa.png',
      mime: 'image/png',
      display_order: 3
    },
    {
      title: 'Linux for Beginners',
      issuer: 'Infosys Springboard',
      issue_date: '2026-06-11',
      assetPath: 'assets/certificates/infosys-linux-beginners.png',
      storageName: 'migrated-infosys-linux-beginners.png',
      mime: 'image/png',
      display_order: 4
    },
    {
      title: 'Python for Beginners',
      issuer: 'Simplilearn',
      issue_date: '2026-05-12',
      assetPath: 'assets/certificates/simplilearn-python-beginners.png',
      storageName: 'migrated-simplilearn-python-beginners.png',
      mime: 'image/png',
      display_order: 5
    },
    {
      title: 'Adobe University Hackathon 2026',
      issuer: 'Adobe',
      issue_date: '2026-01-01',
      assetPath: 'assets/certificates/adobe-university-hackathon.png',
      storageName: 'migrated-adobe-university-hackathon.png',
      mime: 'image/png',
      display_order: 6
    },
    {
      title: 'IBM Z Datathon 2026',
      issuer: 'IBM Z and LinuxONE Community',
      issue_date: '2026-10-17',
      assetPath: 'assets/certificates/ibm-z-datathon.png',
      storageName: 'migrated-ibm-z-datathon.png',
      mime: 'image/png',
      display_order: 7
    }
  ],
  education: [
    {
      stage: 'schooling',
      institution: 'New Crescent Matriculation Higher Secondary School',
      qualification: 'Class X',
      start_year: 2023,
      end_year: 2023,
      score_value: '83.8',
      score_type: 'percentage',
      description: null,
      display_order: 1
    },
    {
      stage: 'higher_secondary',
      institution: 'Raj Matriculation Higher Secondary School',
      qualification: 'Class XII',
      start_year: 2025,
      end_year: 2025,
      score_value: '85.5',
      score_type: 'percentage',
      description: null,
      display_order: 2
    },
    {
      stage: 'engineering',
      institution: 'J.N.N Institute of Engineering',
      qualification: 'B.E. Computer Science and Engineering',
      start_year: 2025,
      end_year: 2029,
      score_value: '8.07',
      score_type: 'cgpa',
      description: null,
      display_order: 3
    }
  ],
  semesters: [
    { semester_number: 1, semester_label: 'Semester 01', academic_year: '2025–2026', cgpa: '8.32', status: 'completed', display_order: 1 },
    { semester_number: 2, semester_label: 'Semester 02', academic_year: '2025–2026', cgpa: '7.83', status: 'completed', display_order: 2 },
    { semester_number: 3, semester_label: 'Semester 03', academic_year: '2026–2027', cgpa: null, status: 'current', display_order: 3 }
  ]
};

function norm(v) {
  return String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

async function checkAssetExists(assetPath) {
  try {
    const res = await fetch(assetPath, { method: 'HEAD' });
    if (res.ok) return { path: assetPath, ok: true };
    const getRes = await fetch(assetPath);
    return { path: assetPath, ok: getRes.ok };
  } catch {
    return { path: assetPath, ok: false };
  }
}

async function fetchAssetBlob(assetPath, fallbackMime) {
  const res = await fetch(assetPath);
  if (!res.ok) throw new Error(`Local asset not found (${res.status}): ${assetPath}`);
  const blob = await res.blob();
  return blob.type ? blob : new Blob([blob], { type: fallbackMime });
}

export function initMigrationManager(supabase, onCompleteRefresh) {
  const openBtn = document.getElementById('openMigrationBtn');
  const panel = document.getElementById('migrationPanel');
  const closeBtn = document.getElementById('closeMigrationBtn');
  const analyzeBtn = document.getElementById('analyzeMigrationBtn');
  const runBtn = document.getElementById('runMigrationBtn');
  const confirmChk = document.getElementById('migrationConfirmChk');
  const statusEl = document.getElementById('migrationStatus');
  const previewEl = document.getElementById('migrationPreview');
  const resultEl = document.getElementById('migrationResults');

  if (!openBtn || !panel) return;

  let lastPlan = null;

  function setStatus(msg, isError = false) {
    statusEl.textContent = msg || '';
    statusEl.className = 'status-msg' + (isError ? ' is-error' : (msg ? ' is-success' : ''));
  }

  function updateRunState() {
    const hasWork = Boolean(lastPlan && lastPlan.pendingCount > 0 && lastPlan.missingAssets.length === 0);
    runBtn.disabled = !(hasWork && confirmChk.checked);
  }

  async function analyze({ preserveResults = false } = {}) {
    if (!preserveResults) {
      setStatus('Inspecting live Supabase tables and local assets…');
      resultEl.hidden = true;
      resultEl.innerHTML = '';
    }
    previewEl.innerHTML = '';
    confirmChk.checked = false;
    runBtn.disabled = true;

    let responses;
    try {
      responses = await Promise.all([
        supabase.from('hero_content').select('*'),
        supabase.from('about_content').select('*').order('display_order', { ascending: true }),
        supabase.from('skills').select('*').order('display_order', { ascending: true }),
        supabase.from('projects').select('*').order('display_order', { ascending: true }),
        supabase.from('project_images').select('*').order('display_order', { ascending: true }),
        supabase.from('certificates').select('*').order('display_order', { ascending: true }),
        supabase.from('education').select('*').order('display_order', { ascending: true }),
        supabase.from('academic_semesters').select('*').order('semester_number', { ascending: true })
      ]);
    } catch (err) {
      if (!preserveResults) setStatus('Analysis failed: ' + err.message, true);
      return;
    }
    const [hRes, aRes, sRes, pRes, piRes, cRes, eRes, semRes] = responses;

    const firstErr = [hRes, aRes, sRes, pRes, piRes, cRes, eRes, semRes].find((r) => r.error);
    if (firstErr) {
      if (!preserveResults) setStatus('Analysis failed: ' + firstErr.error.message, true);
      return;
    }

    const heroRows = hRes.data || [];
    const aboutRows = aRes.data || [];
    const skillRows = sRes.data || [];
    const projectRows = pRes.data || [];
    const projImgRows = piRes.data || [];
    const certRows = cRes.data || [];
    const eduRows = eRes.data || [];
    const semRows = semRes.data || [];

    // Verify all local assets exist
    const assetPaths = [
      STATIC_SNAPSHOT.hero.profileAssetPath,
      STATIC_SNAPSHOT.hero.resumeAssetPath,
      ...STATIC_SNAPSHOT.projects[0].images.map((im) => im.assetPath),
      ...STATIC_SNAPSHOT.certificates.map((c) => c.assetPath)
    ];
    const assetChecks = await Promise.all(assetPaths.map(checkAssetExists));
    const missingAssets = assetChecks.filter((a) => !a.ok).map((a) => a.path);

    const plan = {
      heroRow: heroRows[0] || null,
      needHeroText: heroRows.length === 0,
      needHeroPortrait: !heroRows[0]?.profile_image_path,
      needHeroResume: !heroRows[0]?.resume_path,
      about: {
        existing: aboutRows,
        reviewAlerts: aboutRows
          .filter((r) => norm(r.content) === 'hello' || norm(r.content).length < 12)
          .map((r) => `Existing row "${r.content}" (id: ${r.id}) looks like a test record — kept untouched for your manual review.`),
        needInsertAbout: !aboutRows.some((r) => norm(r.content).includes('aspiring devops and cloud engineer')),
        rowNeedingSubtitle: aboutRows.find((r) => norm(r.content).includes('aspiring devops and cloud engineer') && !String(r.title || '').trim()) || null
      },
      skillsToImport: STATIC_SNAPSHOT.skills.filter(
        (sk) => !skillRows.some((ex) => norm(ex.name) === norm(sk.name))
      ),
      existingSkills: skillRows.map((s) => s.name),
      projectsToImport: STATIC_SNAPSHOT.projects.filter(
        (pr) => !projectRows.some((ex) => norm(ex.title) === norm(pr.title))
      ),
      existingHazardIQ: projectRows.find((ex) => norm(ex.title) === 'hazardiq') || null,
      hazardIQNeedsImages: (() => {
        const hz = projectRows.find((ex) => norm(ex.title) === 'hazardiq');
        if (!hz) return true;
        return projImgRows.filter((im) => im.project_id === hz.id).length === 0;
      })(),
      existingProjects: projectRows.map((p) => p.title),
      certsToImport: STATIC_SNAPSHOT.certificates.filter(
        (c) => !certRows.some((ex) => norm(ex.title) === norm(c.title))
      ),
      existingCerts: certRows.map((c) => c.title),
      eduToImport: STATIC_SNAPSHOT.education.filter(
        (ed) => !eduRows.some((ex) => ex.stage === ed.stage)
      ),
      existingEdu: eduRows,
      semsToImport: (() => {
        const eng = eduRows.find((ex) => ex.stage === 'engineering');
        if (!eng) return STATIC_SNAPSHOT.semesters.slice();
        const existingNums = new Set(semRows.filter((s) => s.education_id === eng.id).map((s) => Number(s.semester_number)));
        return STATIC_SNAPSHOT.semesters.filter((s) => !existingNums.has(s.semester_number));
      })(),
      existingSems: semRows.map((s) => s.semester_label || `Semester ${s.semester_number}`),
      missingAssets,
      pendingCount: 0
    };

    plan.pendingCount =
      (plan.needHeroText || plan.needHeroPortrait || plan.needHeroResume ? 1 : 0) +
      (plan.about.needInsertAbout || plan.about.rowNeedingSubtitle ? 1 : 0) +
      plan.skillsToImport.length +
      (plan.projectsToImport.length || (plan.existingHazardIQ && plan.hazardIQNeedsImages) ? 1 : 0) +
      plan.certsToImport.length +
      plan.eduToImport.length +
      plan.semsToImport.length;

    lastPlan = plan;
    renderPreview(plan);
    updateRunState();

    if (!preserveResults) {
      if (missingAssets.length) {
        setStatus(`Cannot import: ${missingAssets.length} local asset(s) missing.`, true);
      } else if (plan.pendingCount === 0) {
        setStatus('All original portfolio content is already present in Supabase. Nothing to import.');
      } else {
        setStatus(`Preview ready: ${plan.pendingCount} item(s)/group(s) can be safely imported without overwriting existing records.`);
      }
    }
  }

  function renderPreview(plan) {
    const sections = [
      {
        title: '1. Hero',
        willImport: [
          plan.needHeroText ? 'Create Hero text record' : null,
          plan.needHeroPortrait ? 'Upload hero-portrait.png → hero-assets' : null,
          plan.needHeroResume ? 'Upload Nawfal-Resume.pdf → resume-files' : null
        ].filter(Boolean),
        preserved: [
          plan.heroRow ? `Existing Hero text (${plan.heroRow.full_name})` : null,
          plan.heroRow?.profile_image_path ? `Existing portrait (${plan.heroRow.profile_image_path})` : null,
          plan.heroRow?.resume_path ? `Existing résumé (${plan.heroRow.resume_path})` : null
        ].filter(Boolean),
        notes: []
      },
      {
        title: '2. About Me',
        willImport: [
          plan.about.needInsertAbout ? 'Insert original About Me block + subtitle' : null,
          plan.about.rowNeedingSubtitle ? `Fill empty subtitle on existing About Me block ("${STATIC_SNAPSHOT.about.subtitle}")` : null
        ].filter(Boolean),
        preserved: plan.about.existing.map((r) => `Row #${r.display_order}: "${String(r.content || '').slice(0, 42)}…"`),
        notes: plan.about.reviewAlerts
      },
      {
        title: '3. Technical Stack',
        willImport: plan.skillsToImport.map((s) => `${s.name} (icon: ${s.icon_key}, order: ${s.display_order})`),
        preserved: plan.existingSkills,
        notes: []
      },
      {
        title: '4. Projects',
        willImport: [
          ...plan.projectsToImport.map((p) => `${p.title} + 2 screenshots (hazardiq-01.png, hazardiq-02.png)`),
          plan.existingHazardIQ && plan.hazardIQNeedsImages ? 'Upload 2 missing HazardIQ screenshots' : null
        ].filter(Boolean),
        preserved: plan.existingProjects,
        notes: []
      },
      {
        title: '5. Certificates (PNG & PDF supported)',
        willImport: plan.certsToImport.map((c) => `${c.title} (${c.issuer}) — ${c.assetPath}`),
        preserved: plan.existingCerts,
        notes: plan.certsToImport.length
          ? ['Note: If certificate-pdfs bucket restricts MIME types to PDF only, run supabase-migration.sql in Supabase SQL Editor first.']
          : []
      },
      {
        title: '6. Academic Journey',
        willImport: [
          ...plan.eduToImport.map((e) => `Stage: ${e.stage} (${e.institution})`),
          ...plan.semsToImport.map((s) => `${s.semester_label} (${s.status}${s.cgpa ? ', GPA ' + s.cgpa : ''})`)
        ],
        preserved: [
          ...plan.existingEdu.map((e) => `Stage: ${e.stage} (${e.institution})`),
          ...plan.existingSems
        ],
        notes: []
      }
    ];

    previewEl.innerHTML = '';
    if (plan.missingAssets.length) {
      const warn = document.createElement('div');
      warn.className = 'status-msg is-error';
      warn.textContent = 'Missing local assets: ' + plan.missingAssets.join(', ');
      previewEl.appendChild(warn);
    }

    sections.forEach((sec) => {
      const card = document.createElement('div');
      card.className = 'cms-item';
      card.innerHTML = `
        <div class="cms-item-main">
          <div class="cms-item-head">
            <strong class="cms-item-title"></strong>
            <span class="publish-pill ${sec.willImport.length ? '' : 'is-draft'}">${sec.willImport.length ? sec.willImport.length + ' to import' : 'Up to date'}</span>
          </div>
          <p class="cms-item-sub"></p>
        </div>
      `;
      card.querySelector('.cms-item-title').textContent = sec.title;
      const lines = [];
      if (sec.willImport.length) lines.push('Will import: ' + sec.willImport.join('; '));
      if (sec.preserved.length) lines.push('Preserved: ' + sec.preserved.join(', '));
      if (sec.notes.length) lines.push('Notice: ' + sec.notes.join(' | '));
      card.querySelector('.cms-item-sub').textContent = lines.join('\n') || 'No changes.';
      card.querySelector('.cms-item-sub').style.whiteSpace = 'pre-line';
      previewEl.appendChild(card);
    });
  }

  async function runImport() {
    if (!lastPlan || !confirmChk.checked) return;
    runBtn.disabled = true;
    analyzeBtn.disabled = true;
    runBtn.textContent = 'Importing…';
    resultEl.hidden = true;
    resultEl.innerHTML = '';
    setStatus('Running safe idempotent migration…');

    const log = [];
    const ok = (msg) => log.push({ ok: true, msg });
    const fail = (msg) => log.push({ ok: false, msg });

    try {
      // 1. Hero (preserve existing text; only fill missing media)
      if (lastPlan.needHeroText || lastPlan.needHeroPortrait || lastPlan.needHeroResume) {
        try {
          const updates = {};
          if (lastPlan.needHeroText) {
            updates.is_singleton = true;
            updates.full_name = STATIC_SNAPSHOT.hero.full_name;
            updates.role = STATIC_SNAPSHOT.hero.role;
            updates.tagline = STATIC_SNAPSHOT.hero.tagline;
            updates.is_published = true;
          }
          if (lastPlan.needHeroPortrait) {
            const blob = await fetchAssetBlob(STATIC_SNAPSHOT.hero.profileAssetPath, STATIC_SNAPSHOT.hero.profileMime);
            const { error: upErr } = await supabase.storage.from('hero-assets').upload(
              STATIC_SNAPSHOT.hero.profileStorageName,
              blob,
              { cacheControl: '3600', upsert: true, contentType: STATIC_SNAPSHOT.hero.profileMime }
            );
            if (upErr) throw new Error('Hero portrait upload: ' + upErr.message);
            updates.profile_image_path = STATIC_SNAPSHOT.hero.profileStorageName;
          }
          if (lastPlan.needHeroResume) {
            const blob = await fetchAssetBlob(STATIC_SNAPSHOT.hero.resumeAssetPath, STATIC_SNAPSHOT.hero.resumeMime);
            const { error: upErr } = await supabase.storage.from('resume-files').upload(
              STATIC_SNAPSHOT.hero.resumeStorageName,
              blob,
              { cacheControl: '3600', upsert: true, contentType: STATIC_SNAPSHOT.hero.resumeMime }
            );
            if (upErr) throw new Error('Resume PDF upload: ' + upErr.message);
            updates.resume_path = STATIC_SNAPSHOT.hero.resumeStorageName;
          }
          if (lastPlan.heroRow) {
            const { error: dbErr } = await supabase.from('hero_content').update(updates).eq('id', lastPlan.heroRow.id);
            if (dbErr) throw new Error('Hero update: ' + dbErr.message);
          } else {
            const { error: dbErr } = await supabase.from('hero_content').insert([updates]);
            if (dbErr) throw new Error('Hero insert: ' + dbErr.message);
          }
          ok('Hero: missing portrait/résumé/text synced (existing text preserved).');
        } catch (err) {
          fail('Hero: ' + err.message);
        }
      }

      // 2. About Me (never deletes "hello"; only inserts if missing or fills blank subtitle)
      if (lastPlan.about.needInsertAbout || lastPlan.about.rowNeedingSubtitle) {
        try {
          if (lastPlan.about.needInsertAbout) {
            const maxOrder = lastPlan.about.existing.reduce((m, r) => Math.max(m, r.display_order || 0), 0);
            const { error } = await supabase.from('about_content').insert([{
              title: STATIC_SNAPSHOT.about.subtitle,
              content: STATIC_SNAPSHOT.about.content,
              display_order: maxOrder + 1,
              is_published: true
            }]);
            if (error) throw new Error(error.message);
            ok('About Me: original content + subtitle imported.');
          } else if (lastPlan.about.rowNeedingSubtitle) {
            const { error } = await supabase
              .from('about_content')
              .update({ title: STATIC_SNAPSHOT.about.subtitle })
              .eq('id', lastPlan.about.rowNeedingSubtitle.id);
            if (error) throw new Error(error.message);
            ok('About Me: added missing subtitle to existing About block (kept existing rows intact).');
          }
        } catch (err) {
          fail('About Me: ' + err.message);
        }
      }

      // 3. Technical Stack (insert missing original 6 skills; preserve Networking)
      if (lastPlan.skillsToImport.length) {
        try {
          const payload = lastPlan.skillsToImport.map((s) => ({
            name: s.name,
            category: s.category,
            icon_key: s.icon_key,
            display_order: s.display_order,
            is_published: true
          }));
          const { error } = await supabase.from('skills').insert(payload);
          if (error) throw new Error(error.message);
          ok(`Technical Stack: imported ${payload.length} skill(s) (${payload.map((s) => s.name).join(', ')}).`);
        } catch (err) {
          fail('Technical Stack: ' + err.message);
        }
      }

      // 4. Projects (HazardIQ + 2 screenshots)
      if (lastPlan.projectsToImport.length || (lastPlan.existingHazardIQ && lastPlan.hazardIQNeedsImages)) {
        for (const pr of (lastPlan.projectsToImport.length ? lastPlan.projectsToImport : [STATIC_SNAPSHOT.projects[0]])) {
          try {
            let projId = lastPlan.existingHazardIQ ? lastPlan.existingHazardIQ.id : null;
            if (!projId) {
              const { data, error } = await supabase.from('projects').insert([{
                title: pr.title,
                description: pr.description,
                technologies: pr.technologies,
                tags: pr.tags,
                github_url: pr.github_url,
                live_url: pr.live_url,
                display_order: pr.display_order,
                is_published: true
              }]).select().single();
              if (error) throw new Error(error.message);
              projId = data.id;
            }
            if (lastPlan.hazardIQNeedsImages) {
              const imgRows = [];
              for (const im of pr.images) {
                const blob = await fetchAssetBlob(im.assetPath, 'image/png');
                const { error: upErr } = await supabase.storage.from('project-images').upload(
                  im.storageName,
                  blob,
                  { cacheControl: '3600', upsert: true, contentType: 'image/png' }
                );
                if (upErr) throw new Error(`Upload ${im.storageName}: ` + upErr.message);
                imgRows.push({
                  project_id: projId,
                  image_path: im.storageName,
                  alt_text: im.alt_text,
                  display_order: im.display_order
                });
              }
              const { error: imgErr } = await supabase.from('project_images').insert(imgRows);
              if (imgErr) throw new Error('project_images insert: ' + imgErr.message);
            }
            ok('Projects: HazardIQ and 2 screenshots imported.');
          } catch (err) {
            fail('Projects (HazardIQ): ' + err.message);
          }
        }
      }

      // 5. Certificates (7 original PNGs)
      for (const cert of lastPlan.certsToImport) {
        try {
          const blob = await fetchAssetBlob(cert.assetPath, cert.mime);
          const { error: upErr } = await supabase.storage.from('certificate-pdfs').upload(
            cert.storageName,
            blob,
            { cacheControl: '3600', upsert: true, contentType: cert.mime }
          );
          if (upErr) throw new Error(`Upload ${cert.storageName}: ` + upErr.message);
          const { error: dbErr } = await supabase.from('certificates').insert([{
            title: cert.title,
            issuer: cert.issuer,
            issue_date: cert.issue_date,
            pdf_path: cert.storageName,
            display_order: cert.display_order,
            is_published: true
          }]);
          if (dbErr) throw new Error(dbErr.message);
          ok(`Certificate imported: ${cert.title}`);
        } catch (err) {
          fail(`Certificate (${cert.title}): ` + err.message);
        }
      }

      // 6. Academic Journey (3 stages + 3 semesters)
      let engId = lastPlan.existingEdu.find((e) => e.stage === 'engineering')?.id || null;
      for (const ed of lastPlan.eduToImport) {
        try {
          const { data, error } = await supabase.from('education').insert([{
            stage: ed.stage,
            institution: ed.institution,
            qualification: ed.qualification,
            start_year: ed.start_year,
            end_year: ed.end_year,
            score_value: ed.score_value,
            score_type: ed.score_type,
            description: ed.description,
            display_order: ed.display_order,
            is_published: true
          }]).select().single();
          if (error) throw new Error(error.message);
          if (ed.stage === 'engineering') engId = data.id;
          ok(`Education stage imported: ${ed.stage}`);
        } catch (err) {
          fail(`Education (${ed.stage}): ` + err.message);
        }
      }

      if (lastPlan.semsToImport.length && engId) {
        try {
          const semPayload = lastPlan.semsToImport.map((s) => ({
            education_id: engId,
            semester_number: s.semester_number,
            semester_label: s.semester_label,
            academic_year: s.academic_year,
            cgpa: s.cgpa,
            status: s.status,
            display_order: s.display_order,
            is_published: true
          }));
          const { error } = await supabase.from('academic_semesters').insert(semPayload);
          if (error) throw new Error(error.message);
          ok(`Semesters imported: ${semPayload.map((s) => s.semester_label).join(', ')}`);
        } catch (err) {
          fail('Semesters: ' + err.message);
        }
      } else if (lastPlan.semsToImport.length && !engId) {
        fail('Semesters: Skipped because the Engineering education stage could not be created/found.');
      }

      await analyze({ preserveResults: true });
      if (typeof onCompleteRefresh === 'function') {
        try { await onCompleteRefresh(); } catch (_) {}
      }

      resultEl.hidden = false;
      resultEl.innerHTML = log.map((item) =>
        `<div class="status-msg ${item.ok ? 'is-success' : 'is-error'}" style="margin-bottom:0.4rem;">${item.ok ? '✓ ' : '✕ '}${item.msg}</div>`
      ).join('');

      const failures = log.filter((i) => !i.ok).length;
      if (failures) {
        setStatus(`Completed with ${failures} error(s). You can safely fix and retry without creating duplicates.`, true);
      } else {
        setStatus('Migration completed cleanly with 0 errors!');
      }
    } finally {
      analyzeBtn.disabled = false;
      runBtn.textContent = 'Run Import Now';
      updateRunState();
    }
  }

  openBtn.addEventListener('click', async () => {
    panel.hidden = false;
    await analyze();
  });
  closeBtn.addEventListener('click', () => { panel.hidden = true; });
  analyzeBtn.addEventListener('click', analyze);
  confirmChk.addEventListener('change', updateRunState);
  runBtn.addEventListener('click', runImport);
}
