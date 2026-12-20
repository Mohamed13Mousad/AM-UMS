/* UAT additions: per-user Confluence consent & sync, release cache, bulk AI. */
(function(){
'use strict';
const $ = id => document.getElementById(id);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr = (key, fallback, params) => {
  if (typeof t === 'function') {
    const val = t(key, params);
    if (val && val !== key) return val;
  }
  return fallback || key;
};

function activeUser() {
  return typeof currentUser === 'function' ? currentUser() : null;
}

function userKeySuffix() {
  const u = activeUser();
  return u && u.id ? String(u.id) : 'guest';
}

function releaseCacheKey() {
  return `aam_confluence_release_cache_v1:${userKeySuffix()}`;
}

function authStorageKey() {
  return `aam_confluence_auth_v1:${userKeySuffix()}`;
}

function getConfluenceAuth() {
  const key = authStorageKey();
  for (const store of [sessionStorage, localStorage]) {
    try {
      const raw = store.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.accessToken || (parsed.email && parsed.apiToken))) {
        return parsed;
      }
    } catch {}
  }
  return null;
}

function saveConfluenceAuth(auth) {
  const key = authStorageKey();
  const payload = JSON.stringify({
    mode: auth.mode || 'token',
    email: auth.email || '',
    apiToken: auth.apiToken || '',
    accessToken: auth.accessToken || '',
    cloudId: auth.cloudId || '',
    siteUrl: auth.siteUrl || 'https://momkn.atlassian.net',
    account: auth.account || {},
    remember: Boolean(auth.remember),
    connectedAt: new Date().toISOString(),
  });
  sessionStorage.setItem(key, payload);
  if (auth.remember) {
    localStorage.setItem(key, payload);
  } else {
    localStorage.removeItem(key);
  }
}

function clearConfluenceAuth() {
  const key = authStorageKey();
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);
}

function releases() {
  try {
    return JSON.parse(localStorage.getItem(releaseCacheKey()) || '{}').releases || [];
  } catch {
    return [];
  }
}

let selectedReleaseId = null;
let lastRenderedUserId = null;

function updateConfluenceBadge() {
  const badge = $('confluenceConnBadge');
  const reconnectBtn = $('releaseReconnect');
  const disconnectBtn = $('releaseDisconnect');
  const auth = getConfluenceAuth();

  if (badge) {
    if (auth) {
      const labelName = auth.account?.displayName || auth.account?.email || auth.email || 'Confluence';
      badge.className = 'rn-conn-badge online';
      badge.innerHTML = `<i class="fab fa-confluence"></i> <span>${esc(tr('rn.connectedAs', `Connected as: ${labelName}`, { name: labelName }))}</span>`;
    } else {
      badge.className = 'rn-conn-badge offline';
      badge.innerHTML = `<i class="fab fa-confluence"></i> <span>${esc(tr('rn.notConnected', 'Not connected to Confluence'))}</span>`;
    }
  }

  reconnectBtn?.classList.toggle('hidden', !auth);
  disconnectBtn?.classList.toggle('hidden', !auth);
}

function renderReleaseDetails(release) {
  const details = $('releaseDetails');
  if (!details) return;
  if (!release) {
    details.innerHTML = `<p class="rn-empty-state">${esc(tr('rn.selectHint', 'Select a release from the list to view its details.'))}</p>`;
    return;
  }

  let jiraBase = '';
  try {
    const site = new URL(release.siteUrl || release.url);
    if (site.protocol === 'https:' && /^[a-z0-9-]+\.atlassian\.net$/i.test(site.hostname)) {
      jiraBase = site.origin;
    }
  } catch {}

  const jiraChips = jiraBase && Array.isArray(release.jiraIssues) && release.jiraIssues.length
    ? `<div class="rn-jira-list">${release.jiraIssues.map(issue =>
        `<a class="rn-jira-chip" href="${esc(jiraBase)}/browse/${encodeURIComponent(issue)}" target="_blank" rel="noopener noreferrer"><i class="fab fa-jira"></i> ${esc(issue)}</a>`
      ).join('')}</div>`
    : '';

  const updatedText = release.updatedAt ? new Date(release.updatedAt).toLocaleString() : '';

  details.innerHTML = `
    <div class="rn-details-header">
      <div>
        <h3>${esc(release.title || 'Untitled Release')}</h3>
        <div class="rn-item-meta">
          ${release.version ? `<span class="rn-version-pill">${esc(release.version)}</span>` : ''}
          ${updatedText ? `<span><i class="far fa-clock"></i> ${esc(updatedText)}</span>` : ''}
        </div>
      </div>
      ${release.url ? `<a class="btn-secondary" href="${esc(release.url)}" target="_blank" rel="noopener noreferrer"><i class="fas fa-arrow-up-right-from-square"></i> Confluence</a>` : ''}
    </div>
    ${jiraChips}
    <div class="rn-details-body">${esc(release.content || 'No readable text')}</div>
  `;
}

window.initSummaryReports = function () {
  const section = $('page-reports');
  if (!section) return;
  section.querySelector('.uat-report-toolbar')?.remove();
  $('uatSummaryReports')?.remove();
};

window.renderSummaryReports = function () {
  $('uatSummaryReports')?.remove();
};

function readBulkGeminiKey() {
  if (typeof getGeminiApiKey === 'function') return getGeminiApiKey();
  const k = localStorage.getItem('gemini_api_key') || '';
  return k.trim().length > 20 && !k.trim().startsWith('AQ.') ? k.trim() : '';
}

function saveBulkGeminiKey(val) {
  const trimmed = String(val || '').trim();
  if (typeof setGeminiApiKey === 'function') {
    setGeminiApiKey(trimmed);
  } else if (trimmed.length > 20 && !trimmed.startsWith('AQ.')) {
    localStorage.setItem('gemini_api_key', trimmed);
  } else {
    localStorage.removeItem('gemini_api_key');
  }
}

function parseJsonArraySafe(rawText) {
  let cleaned = String(rawText || '').trim();
  if (cleaned.includes('```')) {
    const m = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (m && m[1]) cleaned = m[1].trim();
  }
  const s = cleaned.indexOf('[');
  const e = cleaned.lastIndexOf(']');
  if (s !== -1 && e !== -1 && e > s) cleaned = cleaned.slice(s, e + 1);
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) throw new Error('Invalid AI response format');
  return parsed;
}

async function generateBulkDirectGemini(apiKey, note, project, count) {
  const prompt =
    `You are a Senior QA Engineer. Generate exactly ${count} distinct UAT test cases for project "${project}" based on:\n${note}\n` +
    `Return ONLY a valid JSON array of objects with: title, priority (Critical/High/Medium/Low), description, preconditions, steps (array of strings), expectedResult (string). No markdown.`;
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-3-flash-preview'];
  let lastErr = null;
  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return parseJsonArraySafe(raw).slice(0, count);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Gemini API request failed');
}

function generateBulkOffline(note, project, count) {
  const base = typeof generateTestCasesLocally === 'function'
    ? generateTestCasesLocally(note)
    : [{
        title: `Verify ${project}: ${note.slice(0, 60)}`,
        priority: 'High',
        steps: ['Open target module', 'Execute scenario from requirement', 'Verify output'],
        expected_result: 'System handles the requirement as expected.',
      }];

  const out = [];
  for (let i = 0; i < count; i++) {
    const src = base[i % base.length];
    const cycle = Math.floor(i / base.length);
    out.push({
      title: cycle > 0 ? `${src.title} (Variant ${cycle + 1})` : src.title,
      priority: src.priority || 'Medium',
      description: src.description || `Generated offline for ${project}: ${note.slice(0, 120)}`,
      preconditions: src.preconditions || 'Environment: UAT. User logged in.',
      steps: Array.isArray(src.steps) ? src.steps : [],
      expectedResult: src.expected_result || src.expectedResult || 'System behaves as expected.',
      module: project,
    });
  }
  return out;
}

function initBulk() {
  $('bulkAiBtn')?.addEventListener('click', () => {
    if (!hasPermission('create_tc')) { showToast('No permission', 'error'); return; }
    const defaultProj = (typeof DB !== 'undefined' && Array.isArray(DB.settings?.modules) && DB.settings.modules[0]) || 'Payments';
    const existingKey = readBulkGeminiKey();

    openModal(
      'Bulk AI Test Cases',
      `<div style="display:grid;gap:.75rem">
        <div>
          <label>AI Provider</label>
          <select id="bulkProvider" class="form-input">
            <option value="gemini">Gemini (Google AI)</option>
            <option value="offline">Offline Smart Generator (No API Key)</option>
            <option value="copilot">Microsoft Copilot (Requires Azure/Copilot API)</option>
          </select>
        </div>
        <div id="bulkGeminiKeyRow" style="padding:.65rem .8rem;border:1px solid var(--border);border-radius:8px;background:var(--surface2)">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;flex-wrap:wrap">
            <span id="bulkKeyStatus" style="font-size:.82rem;font-weight:600;color:${existingKey ? 'var(--success)' : 'var(--warning)'}">
              ${existingKey ? '✓ Gemini API Key configured' : '⚠ No Gemini API Key (will fallback to Offline Smart Mode unless configured)'}
            </span>
            <button type="button" id="bulkToggleKeyBtn" class="btn-secondary" style="padding:.28rem .65rem;font-size:.78rem">
              ${existingKey ? 'Change Key' : 'Set Gemini Key'}
            </button>
          </div>
          <div id="bulkKeyEditor" class="hidden" style="margin-top:.55rem;display:flex;gap:.45rem;align-items:center">
            <input type="password" id="bulkGeminiKeyInput" class="form-input" placeholder="AIzaSy..." value="${esc(existingKey)}" autocomplete="off" />
            <button type="button" id="bulkSaveKeyBtn" class="btn-primary" style="padding:.45rem .85rem;white-space:nowrap">Save</button>
          </div>
        </div>
        <div>
          <label>Project</label>
          <input id="bulkProject" class="form-input" value="${esc(defaultProj)}">
        </div>
        <div>
          <label>Number of Test Cases (1-50)</label>
          <input id="bulkCount" type="number" min="1" max="50" value="5" class="form-input">
        </div>
        <div>
          <label>Requirement / UAT Note</label>
          <textarea id="bulkNote" class="form-input" rows="5" placeholder="Describe the feature or paste UAT notes in English or Arabic..."></textarea>
        </div>
        <div id="bulkResult" aria-live="polite"></div>
      </div>`,
      `<button class="btn-primary" id="bulkGenerate">Generate</button><button class="btn-secondary" id="bulkSave" disabled>Save All</button>`
    );

    const syncProviderUi = () => {
      const p = $('bulkProvider')?.value;
      const row = $('bulkGeminiKeyRow');
      if (row) row.classList.toggle('hidden', p !== 'gemini');
    };
    $('bulkProvider')?.addEventListener('change', syncProviderUi);
    syncProviderUi();

    $('bulkToggleKeyBtn')?.addEventListener('click', () => {
      $('bulkKeyEditor')?.classList.toggle('hidden');
      $('bulkGeminiKeyInput')?.focus();
    });

    $('bulkSaveKeyBtn')?.addEventListener('click', () => {
      const val = $('bulkGeminiKeyInput')?.value.trim() || '';
      saveBulkGeminiKey(val);
      const hasKey = Boolean(readBulkGeminiKey());
      if ($('bulkKeyStatus')) {
        $('bulkKeyStatus').style.color = hasKey ? 'var(--success)' : 'var(--warning)';
        $('bulkKeyStatus').textContent = hasKey
          ? '✓ Gemini API Key configured'
          : '⚠ No Gemini API Key (will fallback to Offline Smart Mode unless configured)';
      }
      if ($('bulkToggleKeyBtn')) $('bulkToggleKeyBtn').textContent = hasKey ? 'Change Key' : 'Set Gemini Key';
      $('bulkKeyEditor')?.classList.add('hidden');
      showToast(hasKey ? 'Gemini API Key saved' : 'Gemini API Key cleared', hasKey ? 'success' : 'info');
    });

    let pending = [];
    $('bulkGenerate')?.addEventListener('click', async () => {
      const provider = $('bulkProvider').value;
      const count = Math.max(1, Math.min(50, Number($('bulkCount').value) || 5));
      const note = $('bulkNote').value.trim();
      const project = $('bulkProject').value.trim() || 'General';
      const typedKey = $('bulkGeminiKeyInput')?.value.trim() || '';
      const apiKey = (typedKey.length > 20 && !typedKey.startsWith('AQ.')) ? typedKey : readBulkGeminiKey();

      if (!note) { showToast('Enter a requirement', 'error'); return; }
      $('bulkGenerate').disabled = true;
      $('bulkSave').disabled = true;
      $('bulkResult').textContent = 'Generating...';

      try {
        let cases = null;
        let modeNote = '';

        if (provider === 'offline') {
          cases = generateBulkOffline(note, project, count);
          modeNote = 'Generated with Offline Smart Mode.';
        } else if (provider === 'copilot') {
          const res = await fetch('/api/bulk-ai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider, count, note, project }),
          });
          const result = await res.json().catch(() => ({}));
          if (!res.ok || !result.success) {
            throw new Error(result.message || 'Microsoft Copilot is not configured. Switch to Gemini or Offline Smart Generator.');
          }
          cases = Array.isArray(result.testCases) ? result.testCases : [];
        } else {
          // Gemini: try server /api/bulk-ai first, then direct browser Gemini, then Offline Smart fallback
          try {
            const res = await fetch('/api/bulk-ai', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ provider: 'gemini', count, note, project, apiKey }),
            });
            const result = await res.json().catch(() => ({}));
            if (res.ok && result.success && Array.isArray(result.testCases)) {
              cases = result.testCases;
            } else if (apiKey) {
              cases = await generateBulkDirectGemini(apiKey, note, project, count);
            } else {
              throw new Error(result.message || 'Gemini key not configured');
            }
          } catch (proxyOrGeminiErr) {
            if (apiKey && !cases) {
              try {
                cases = await generateBulkDirectGemini(apiKey, note, project, count);
              } catch (directErr) {
                cases = generateBulkOffline(note, project, count);
                modeNote = `Gemini failed (${directErr.message}) — generated using Offline Smart Mode.`;
              }
            } else if (!cases) {
              cases = generateBulkOffline(note, project, count);
              modeNote = 'No Gemini API key configured — generated using Offline Smart Mode.';
            }
          }
        }

        pending = (Array.isArray(cases) ? cases : []).slice(0, count).map(tc => ({ ...tc, module: project }));
        $('bulkResult').innerHTML =
          `<p style="font-weight:600;margin-bottom:.4rem">${pending.length} cases ready. Review before saving.${modeNote ? ` <span style="font-weight:400;color:var(--text-muted)">(${esc(modeNote)})</span>` : ''}</p>` +
          pending.map((tc, i) => `<label style="display:block;margin:.4rem 0"><input type="checkbox" data-bulk-select="${i}" checked> ${esc(tc.title || 'Untitled')}</label>`).join('');
        $('bulkSave').disabled = !pending.length;
      } catch (err) {
        $('bulkResult').innerHTML = `<p style="color:var(--danger);font-size:.85rem">${esc(err.message)}</p>`;
      } finally {
        $('bulkGenerate').disabled = false;
      }
    });

    $('bulkSave')?.addEventListener('click', () => {
      const selected = [...document.querySelectorAll('[data-bulk-select]:checked')].map(el => pending[Number(el.dataset.bulkSelect)]).filter(Boolean);
      if (!selected.length) return;
      const group = 'AI-' + new Date().toISOString().replace(/\D/g, '').slice(0, 14) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      selected.forEach(tc => DB.testCases.push({
        id: 'TC-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
        groupId: group,
        title: tc.title || 'Untitled',
        module: tc.module || 'General',
        priority: tc.priority || 'Medium',
        status: 'Pending',
        assignedTo: '',
        description: tc.description || '',
        preconditions: tc.preconditions || '',
        steps: Array.isArray(tc.steps) ? tc.steps : [],
        expectedResult: tc.expectedResult || tc.expected_result || '',
        actualResult: '',
        environment: 'UAT',
        version: '',
        createdBy: activeUser()?.id || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
      saveDB();
      if (typeof updateBadges === 'function') updateBadges();
      if (typeof addAuditEntry === 'function') addAuditEntry('CREATE', 'Test Case', `Bulk AI saved ${selected.length} test cases in ${group}`);
      closeModal();
      renderTestCases();
      showToast(`${selected.length} test cases saved in ${group}`, 'success');
    });
  });
}

window.initUATExtensions = function () {
  initBulk();
};

window.renderReleaseNotes = function () {
  const uid = userKeySuffix();
  if (lastRenderedUserId !== uid) {
    lastRenderedUserId = uid;
    selectedReleaseId = null;
    if ($('releaseSyncStatus')) $('releaseSyncStatus').textContent = '';
  }
  updateConfluenceBadge();
  const list = $('releaseList');
  if (!list) return;

  const q = ($('releaseSearch')?.value || '').toLowerCase();
  const allRows = releases();
  const rows = allRows.filter(x =>
    (x.title || '').toLowerCase().includes(q) ||
    (x.version || '').toLowerCase().includes(q) ||
    (x.content || '').toLowerCase().includes(q)
  );

  if (!rows.length) {
    list.innerHTML = `<p class="rn-empty-state">${esc(tr('rn.noCached', 'No cached releases for your account yet. Click "Sync from Confluence" to authorize and fetch Release Notes.'))}</p>`;
    renderReleaseDetails(null);
    return;
  }

  if (!selectedReleaseId || !rows.some(r => String(r.id) === String(selectedReleaseId))) {
    selectedReleaseId = rows[0].id;
  }

  list.innerHTML = rows.map(x => {
    const isActive = String(x.id) === String(selectedReleaseId);
    const updatedShort = x.updatedAt ? new Date(x.updatedAt).toLocaleDateString() : '';
    const issueCount = Array.isArray(x.jiraIssues) ? x.jiraIssues.length : 0;
    return `
      <div class="uat-summary rn-item ${isActive ? 'active' : ''}" data-rel="${esc(x.id)}">
        <div class="rn-item-top">
          <strong>${esc(x.title)}</strong>
          ${x.version ? `<span class="rn-version-pill">${esc(x.version)}</span>` : ''}
        </div>
        <div class="rn-item-meta">
          ${updatedShort ? `<span>${esc(updatedShort)}</span>` : ''}
          ${issueCount ? `<span>• ${issueCount} Jira</span>` : ''}
        </div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-rel]').forEach(card => {
    card.addEventListener('click', () => {
      selectedReleaseId = card.dataset.rel;
      renderReleaseNotes();
    });
  });

  const active = rows.find(r => String(r.id) === String(selectedReleaseId)) || rows[0];
  renderReleaseDetails(active);
};

async function syncConfluenceWithAuth(auth) {
  const statusEl = $('releaseSyncStatus');
  const syncBtn = $('releaseSync');
  const isAr = typeof getCurrentLanguage === 'function' && getCurrentLanguage() === 'ar';

  if (statusEl) statusEl.textContent = isAr ? 'جاري المزامنة من Confluence بحسابك الشخصي...' : 'Syncing Release Notes from Confluence using your account...';
  if (syncBtn) syncBtn.disabled = true;

  try {
    const payload = auth.mode === 'oauth'
      ? { accessToken: auth.accessToken, cloudId: auth.cloudId, email: auth.account?.email || '' }
      : { email: auth.email, apiToken: auth.apiToken, siteUrl: auth.siteUrl };

    const res = await fetch('/api/confluence/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (res.status === 401 || data.code === 'AUTH_REQUIRED' || data.code === 'INVALID_CREDENTIALS') {
      clearConfluenceAuth();
      updateConfluenceBadge();
      throw new Error(data.message || (isAr ? 'انتهت صلاحية ربط Confluence. أعد الموافقة والربط بحسابك.' : 'Confluence authorization expired. Please reconnect your account.'));
    }

    if (!res.ok || !data.success) {
      throw new Error(data.message || (isAr ? 'تعذرت المزامنة من Confluence' : 'Confluence sync failed'));
    }

    if (data.account) {
      saveConfluenceAuth({ ...auth, account: data.account });
    }

    localStorage.setItem(releaseCacheKey(), JSON.stringify({
      releases: data.releases || [],
      lastSync: data.lastSync || new Date().toISOString(),
      account: data.account || auth.account || {},
    }));

    if (typeof addAuditEntry === 'function') {
      addAuditEntry('EXPORT', 'Confluence', `Synced ${(data.releases || []).length} release notes as ${data.account?.email || auth.email || 'user'}`);
    }

    renderReleaseNotes();
    renderSummaryReports();

    const msg = isAr
      ? `تمت مزامنة ${(data.releases || []).length} إصدار بنجاح`
      : `Synced ${(data.releases || []).length} release notes`;
    if (statusEl) statusEl.textContent = msg;
    if (typeof showToast === 'function') showToast(msg, 'success');
  } catch (err) {
    if (statusEl) statusEl.textContent = (isAr ? 'تعذرت المزامنة: ' : 'Sync failed: ') + err.message;
    if (typeof showToast === 'function') showToast(err.message, 'error');
  } finally {
    if (syncBtn) syncBtn.disabled = false;
  }
}

function openConfluenceConsentPopup() {
  const lang = typeof getCurrentLanguage === 'function' ? getCurrentLanguage() : 'en';
  const isAr = lang === 'ar';
  const statusEl = $('releaseSyncStatus');
  const u = activeUser();

  const params = new URLSearchParams({ lang });
  if (u?.id) params.set('uid', String(u.id));
  if (u?.name) params.set('name', String(u.name));
  if (u?.email) params.set('email', String(u.email));

  const width = 460;
  const height = 680;
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
  const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));

  const popup = window.open(
    `/confluence-consent.html?${params.toString()}`,
    'amums_confluence_consent',
    `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,location=yes,resizable=yes,scrollbars=yes`
  );

  if (!popup) {
    const blockedMsg = isAr
      ? 'المتصفح حظر النافذة المنبثقة (Popup). من فضلك اسمح بالـ Popups لهذا الموقع وحاول مرة أخرى.'
      : 'Popup window was blocked by your browser. Please allow popups for this site and try again.';
    if (statusEl) statusEl.textContent = blockedMsg;
    if (typeof showToast === 'function') showToast(blockedMsg, 'error');
    return;
  }

  if (statusEl) {
    statusEl.textContent = isAr
      ? 'في انتظار تأكيد حساب Atlassian في النافذة المنبثقة...'
      : 'Waiting for your Atlassian account confirmation in the popup...';
  }

  let settled = false;
  let closedTimer = null;

  function cleanup() {
    window.removeEventListener('message', onMessage);
    if (closedTimer) {
      clearInterval(closedTimer);
      closedTimer = null;
    }
  }

  function onMessage(event) {
    if (event.origin !== window.location.origin) return;
    const msg = event.data;
    if (!msg || msg.type !== 'AMUMS_CONFLUENCE_AUTH') return;

    settled = true;
    cleanup();

    if (!msg.approved) {
      const deniedMsg = msg.message || (isAr ? 'تم إلغاء ربط حساب Confluence.' : 'Confluence sign-in was cancelled.');
      if (statusEl) statusEl.textContent = deniedMsg;
      if (typeof showToast === 'function') showToast(deniedMsg, 'warning');
      return;
    }

    saveConfluenceAuth(msg);
    updateConfluenceBadge();
    syncConfluenceWithAuth(msg);
  }

  window.addEventListener('message', onMessage);

  closedTimer = setInterval(() => {
    if (popup.closed) {
      cleanup();
      if (!settled && statusEl) {
        statusEl.textContent = isAr ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمام الربط.' : 'Sign-in window was closed before completing.';
      }
    }
  }, 400);
}

window.initReleaseNotes = function () {
  $('releaseSearch')?.addEventListener('input', renderReleaseNotes);

  $('releaseSync')?.addEventListener('click', () => {
    const auth = getConfluenceAuth();
    if (!auth) {
      openConfluenceConsentPopup();
      return;
    }
    syncConfluenceWithAuth(auth);
  });

  $('releaseReconnect')?.addEventListener('click', () => {
    openConfluenceConsentPopup();
  });

  $('releaseDisconnect')?.addEventListener('click', () => {
    const isAr = typeof getCurrentLanguage === 'function' && getCurrentLanguage() === 'ar';
    clearConfluenceAuth();
    localStorage.removeItem(releaseCacheKey());
    selectedReleaseId = null;
    renderReleaseNotes();
    const msg = isAr ? 'تم فصل حساب Confluence وحذف بيانات الربط الخاصة بك.' : 'Disconnected your Confluence account.';
    if ($('releaseSyncStatus')) $('releaseSyncStatus').textContent = msg;
    if (typeof showToast === 'function') showToast(msg, 'info');
  });
};
})();
