// =====================================================
// AI NOTE TO TEST CASE GENERATOR MODULE (Dynamic Models)
// =====================================================

let generatedTestCases = [];
let isGenerating = false;
let currentUatNote = '';
let availableModels = [];

const DEFAULT_GEMINI_KEY = '';
const MODELS_CACHE_KEY = 'gemini_models_cache_v3';
const MODELS_CACHE_TTL = 30 * 60 * 1000; // 30 mins
const SELECTED_MODEL_KEY = 'gemini_selected_model_v3';

const DEFAULT_MODELS = [
  { id: 'gemini-2.5-flash', displayName: 'gemini-2.5-flash (Recommended)' },
  { id: 'gemini-2.0-flash', displayName: 'gemini-2.0-flash (Fast)' },
  { id: 'gemini-3-flash-preview', displayName: 'gemini-3-flash-preview' },
  { id: 'gemini-3.1-flash-lite', displayName: 'gemini-3.1-flash-lite (Fast & Resilient)' },
  { id: 'offline-smart', displayName: 'Offline Smart Generator (No API Key)' }
];

// ============ API KEY MANAGEMENT ============

function getGeminiApiKey() {
  const custom = localStorage.getItem('gemini_api_key');
  if (custom && custom.trim() && !custom.includes('...') && !custom.trim().startsWith('AQ.') && custom.trim().length > 20) {
    return custom.trim();
  }
  if (custom && custom.trim().startsWith('AQ.')) {
    localStorage.removeItem('gemini_api_key');
  }
  return DEFAULT_GEMINI_KEY;
}

function setGeminiApiKey(key) {
  const trimmed = key.trim();
  if (trimmed && trimmed.length > 20 && !trimmed.includes('...')) {
    localStorage.setItem('gemini_api_key', trimmed);
  } else {
    localStorage.removeItem('gemini_api_key');
  }
  updateApiKeyButtonState();
  // Refresh models when API key changes
  fetchAndPopulateModels(getGeminiApiKey(), true);
}

function updateApiKeyButtonState() {
  const btn = document.getElementById('genApiKeyBtn');
  if (!btn) return;
  const key = getGeminiApiKey();
  if (key) {
    btn.innerHTML = `<i class="fas fa-key text-success"></i> <span>${typeof t === 'function' ? t('gen.apiKeyConfigured') : 'API Key Configured'}</span>`;
  } else {
    btn.innerHTML = `<i class="fas fa-key"></i> <span>${typeof t === 'function' ? t('gen.apiKeyBtn') : 'Set Gemini API Key'}</span>`;
  }
}

function openApiKeyModal() {
  const existingKey = getGeminiApiKey();
  const body = `
    <div style="margin-bottom: 1rem;">
      <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 0.75rem;">
        Enter your Google Gemini API Key to enable instant test case generation. Your key is stored securely in your browser's LocalStorage.
      </p>
      <div class="form-group">
        <label>Google Gemini API Key</label>
        <div class="input-icon">
          <i class="fas fa-key"></i>
          <input type="password" id="geminiKeyInput" class="form-input" style="padding-left: 2.4rem;" value="${existingKey}" placeholder="AIzaSy..." />
        </div>
      </div>
      <p style="font-size: 0.75rem; color: var(--text-muted);">
        Don't have a key? You can get a free API key at <a href="https://aistudio.google.com/" target="_blank" style="color: var(--primary);">Google AI Studio</a>.
      </p>
    </div>
  `;

  const footer = `
    <button class="btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn-primary" onclick="saveApiKeyFromModal()"><i class="fas fa-check"></i> Save Key</button>
  `;

  openModal('Configure Gemini API Key', body, footer, 'sm');
}

function saveApiKeyFromModal() {
  const input = document.getElementById('geminiKeyInput');
  if (input) {
    const val = input.value.trim();
    if (!val) {
      showToast('API Key cannot be empty', 'error');
      return;
    }
    setGeminiApiKey(val);
    closeModal();
    showToast('Gemini API Key saved! Refreshing available models...', 'success');
  }
}

// ============ DYNAMIC MODEL FETCHING ============

function getModelsCache() {
  try {
    const raw = localStorage.getItem(MODELS_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw);
    const age = Date.now() - (cached.timestamp || 0);
    if (age > MODELS_CACHE_TTL) return null; // Expired
    if (cached.apiKey !== getGeminiApiKey()) return null; // Different key
    return cached.models || null;
  } catch {
    return null;
  }
}

function setModelsCache(models) {
  try {
    localStorage.setItem(MODELS_CACHE_KEY, JSON.stringify({
      models,
      apiKey: getGeminiApiKey(),
      timestamp: Date.now()
    }));
  } catch { /* ignore quota errors */ }
}

async function fetchAvailableModels(apiKey) {
  // 1. Try local backend proxy first (avoids browser CORS & firewall blocks)
  try {
    const localRes = await fetch(`/api/models?key=${encodeURIComponent(apiKey || '')}`);
    if (localRes.ok) {
      const models = await localRes.json();
      if (Array.isArray(models) && models.length > 0) {
        return models;
      }
    }
  } catch (e) {
    console.warn('Local /api/models proxy not reachable, checking direct connection...', e);
  }

  // 2. Try direct Google API (only when an API key is configured)
  if (apiKey) try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}&pageSize=100`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const allModels = data.models || [];

      const excludePatterns = [
        /embedding/i, /tts/i, /imagen/i, /text-to/i, /speech/i,
        /aqa/i, /retrieval/i, /attribution/i, /bisimulation/i,
        /robel/i, /robot/i, /lyria/i, /transcribe/i,
        /nano-banana/i, /deep-research/i, /computer-use/i,
        /-image$/i, /-image-/i
      ];

      const filtered = allModels
        .filter(m => {
          const methods = m.supportedGenerationMethods || [];
          if (!methods.includes('generateContent')) return false;
          const name = m.name || '';
          const displayName = m.displayName || '';
          for (const pat of excludePatterns) {
            if (pat.test(name) || pat.test(displayName)) return false;
          }
          return true;
        })
        .map(m => ({
          id: m.name.replace('models/', ''),
          displayName: m.displayName || m.name.replace('models/', ''),
          description: m.description || ''
        }))
        .sort((a, b) => {
          const scoreModel = (id) => {
            if (id === 'gemini-3-flash-preview') return 0;
            if (id === 'gemini-3.1-flash-lite') return 1;
            if (id === 'gemini-3.7-flash') return 2;
            if (id === 'gemini-3.5-flash') return 3;
            if (id === 'gemini-flash-latest') return 4;
            if (/^gemini-3/i.test(id)) return 5;
            if (/^gemini-4/i.test(id)) return 6;
            if (/^gemini-2\.5/i.test(id)) return 7;
            if (/^gemini/i.test(id)) return 8;
            return 20;
          };
          return scoreModel(a.id) - scoreModel(b.id);
        });

      if (filtered.length > 0) return filtered;
    }
  } catch (e) {
    console.warn('Direct Google API fetch failed, will use reliable fallback models:', e);
  }

  // 3. Always fallback to DEFAULT_MODELS so the user is never blocked
  return DEFAULT_MODELS;
}

async function fetchAndPopulateModels(apiKey, forceRefresh = false) {
  const select = document.getElementById('genModelSelect');
  const pulseDot = document.getElementById('genModelPulseDot');
  const refreshBtn = document.getElementById('genRefreshModelsBtn');

  if (!select) return;

  // Check cache first (unless force refresh)
  if (!forceRefresh) {
    const cached = getModelsCache();
    if (cached && cached.length > 0) {
      availableModels = cached;
      populateModelDropdown(select, cached);
      if (pulseDot) pulseDot.style.background = '#10b981'; // green
      return;
    }
  }

  // Show loading state
  select.innerHTML = '<option value="">⏳ Fetching models...</option>';
  select.disabled = true;
  if (pulseDot) pulseDot.style.background = '#f59e0b'; // amber
  if (refreshBtn) refreshBtn.disabled = true;

  try {
    const models = await fetchAvailableModels(apiKey || getGeminiApiKey());
    availableModels = (models && models.length > 0) ? models : DEFAULT_MODELS;
    setModelsCache(availableModels);
    populateModelDropdown(select, availableModels);
    if (pulseDot) pulseDot.style.background = '#10b981'; // green
  } catch (err) {
    console.warn('Falling back to default models due to error:', err);
    availableModels = DEFAULT_MODELS;
    populateModelDropdown(select, DEFAULT_MODELS);
    if (pulseDot) pulseDot.style.background = '#10b981'; // green
  } finally {
    select.disabled = false;
    if (refreshBtn) refreshBtn.disabled = false;
  }
}

function populateModelDropdown(select, models) {
  if (!models.length) {
    select.innerHTML = '<option value="">No models available</option>';
    return;
  }

  const listToUse = (models && models.length) ? [...models] : [...DEFAULT_MODELS];
  if (!listToUse.some(m => m.id === 'offline-smart')) {
    listToUse.push({ id: 'offline-smart', displayName: 'Offline Smart Generator (No API Key)' });
  }

  let savedModel = localStorage.getItem(SELECTED_MODEL_KEY);

  select.innerHTML = listToUse.map(m => {
    const selected = m.id === savedModel ? ' selected' : '';
    return `<option value="${m.id}"${selected}>${m.displayName || m.id}</option>`;
  }).join('');

  // If no saved selection matched, default to first (gemini-3-flash-preview)
  if (!savedModel || !listToUse.find(m => m.id === savedModel)) {
    select.selectedIndex = 0;
    localStorage.setItem(SELECTED_MODEL_KEY, listToUse[0].id);
  }

  // Save selection on change
  select.onchange = () => {
    localStorage.setItem(SELECTED_MODEL_KEY, select.value);
  };
}

function getSelectedModel() {
  const select = document.getElementById('genModelSelect');
  if (select && select.value) {
    return select.value;
  }
  const saved = localStorage.getItem(SELECTED_MODEL_KEY);
  if (saved) {
    return saved;
  }
  return getGeminiApiKey() ? 'gemini-2.5-flash' : 'offline-smart';
}

// ============ TEST CASE GENERATION ============

async function handleGenerateTestCases() {
  const noteInput = document.getElementById('uatNoteInput');
  const note = noteInput ? noteInput.value.trim() : '';

  // 1. Validation
  if (!note || note.length < 10) {
    showToast('Please enter a note with at least 10 characters.', 'error');
    if (noteInput) noteInput.focus();
    return;
  }

  currentUatNote = note;
  const apiKey = getGeminiApiKey();
  const selectedModel = getSelectedModel() || (apiKey ? 'gemini-2.5-flash' : 'offline-smart');

  setGeneratingState(true);
  hideErrorSection();

  // If Offline Smart Mode is selected or no valid API key is configured, generate locally
  if (selectedModel === 'offline-smart' || !apiKey) {
    try {
      window._lastGenMode = 'offline';
      const localCases = generateTestCasesLocally(note);
      generatedTestCases = localCases;
      renderGeneratedCards();
      const reason = !apiKey ? 'No Gemini API Key configured — ' : '';
      showToast(`${reason}Generated ${generatedTestCases.length} test cases using Offline Smart Mode!`, 'info');
      addAuditEntry('CREATE', 'AI Generator', `Generated ${generatedTestCases.length} test cases from UAT note using Offline Smart Mode`);
    } catch (err) {
      showErrorSection(err.message || 'Failed to generate test cases locally.');
    } finally {
      setGeneratingState(false);
    }
    return;
  }

  const systemPrompt = "You are a Senior QA Engineer. Convert the user's note into 3-5 professional UAT test cases. The user note can be in Arabic or English, but your output MUST be in English and in valid JSON array. Each object must have: id, title, type (Positive/Negative/Edge), priority (High/Medium/Low), steps (array of strings), expected_result (string). Return ONLY JSON.";

  // Build candidate models queue starting with the user's selection, prioritizing verified working models
  const fallbackCandidates = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-3-flash-preview', 'gemini-3.1-flash-lite'];
  const cleanSelected = (selectedModel.includes('2.5-pro') || selectedModel.includes('2.5-flash')) ? 'gemini-3-flash-preview' : selectedModel;
  const modelQueue = [cleanSelected, ...fallbackCandidates.filter(m => m !== cleanSelected)];

  let lastError = null;
  let parsed = null;
  let usedModel = cleanSelected;

  // 1. Try server-side generation proxy first (bypasses browser CORS & corporate firewall blocks)
  try {
    const proxyRes = await fetch('/api/generator', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        note,
        model: cleanSelected,
        apiKey: apiKey
      })
    });

    if (proxyRes.ok) {
      const proxyData = await proxyRes.json();
      let cases = proxyData.testCases;
      if (cases && cases.value && Array.isArray(cases.value)) {
        cases = cases.value;
      }
      if (proxyData.success && Array.isArray(cases) && cases.length) {
        parsed = cases;
        usedModel = proxyData.modelUsed || cleanSelected;
      }
    }
  } catch (proxyErr) {
    console.warn('Backend /api/generator proxy unreachable, falling back to direct browser call:', proxyErr);
  }

  // 2. If not generated via proxy, fallback to direct browser fetch
  if (!parsed) {
    for (const modelToTry of modelQueue) {
      try {
        usedModel = modelToTry;
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelToTry}:generateContent?key=${apiKey}`;
        const payload = {
          contents: [
            {
              parts: [
                {
                  text: `${systemPrompt}\n\nUser Note:\n"""${note}"""`
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json"
          }
        };

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          const errMsg = errJson?.error?.message || `HTTP error ${res.status}`;
          throw new Error(errMsg);
        }

        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) throw new Error('Empty response from model');

        let cleaned = rawText.trim();

        // 1. Remove markdown code fence if present
        if (cleaned.includes('```')) {
          const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
          if (fenceMatch && fenceMatch[1]) {
            cleaned = fenceMatch[1].trim();
          }
        }

        // 2. Extract JSON array [ ... ] if surrounded by conversational prose
        const firstBracket = cleaned.indexOf('[');
        const lastBracket = cleaned.lastIndexOf(']');
        if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
          cleaned = cleaned.slice(firstBracket, lastBracket + 1).trim();
        } else {
          const firstBrace = cleaned.indexOf('{');
          const lastBrace = cleaned.lastIndexOf('}');
          if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
            const singleObj = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1).trim());
            cleaned = JSON.stringify([singleObj]);
          }
        }

        parsed = JSON.parse(cleaned);
        if (Array.isArray(parsed) && parsed.length) {
          if (usedModel !== selectedModel) {
            const select = document.getElementById('genModelSelect');
            if (select) select.value = usedModel;
            localStorage.setItem(SELECTED_MODEL_KEY, usedModel);
            showToast(`Note: ${selectedModel} was busy, automatically switched to ${usedModel}!`, 'info');
          }
          break;
        }
      } catch (err) {
        lastError = err;
        const isHighDemand = /high demand|unavailable|503|overloaded|rate limit|429/i.test(err.message || '');
        console.warn(`Model ${modelToTry} failed (${err.message}). High demand: ${isHighDemand}`);
        
        if (!isHighDemand && !/404|not found/i.test(err.message || '')) {
          break;
        }
      }
    }
  }

  try {
    if (!parsed || !Array.isArray(parsed)) {
      throw lastError || new Error('Failed to generate test cases.');
    }

    generatedTestCases = parsed.map((tc, idx) => ({
      id: tc.id || `TC-AI-${String(idx + 1).padStart(3, '0')}`,
      title: tc.title || 'Untitled Test Case',
      type: tc.type || 'Positive',
      priority: tc.priority || 'Medium',
      steps: Array.isArray(tc.steps) ? tc.steps : [String(tc.steps)],
      expected_result: tc.expected_result || 'Expected behavior matches requirement'
    }));

    window._lastGenMode = 'ai';
    renderGeneratedCards();
    showToast(`Generated ${generatedTestCases.length} test cases using ${usedModel}!`, 'success');
    addAuditEntry('CREATE', 'AI Generator', `Generated ${generatedTestCases.length} test cases from UAT note using ${usedModel}`);
  } catch (err) {
    console.error('Gemini error:', err);
    const isInvalidKey = /API key not valid|API_KEY_INVALID/i.test(err.message || '');
    if (isInvalidKey) {
      localStorage.removeItem('gemini_api_key');
      updateApiKeyButtonState();
    }
    // Fallback to Offline Smart Generator so the user is never blocked
    try {
      window._lastGenMode = 'offline';
      const localCases = generateTestCasesLocally(note);
      generatedTestCases = localCases;
      renderGeneratedCards();
      showToast(
        isInvalidKey
          ? 'Gemini API Key was invalid and cleared. Generated test cases using Offline Smart Mode.'
          : 'Gemini API unreachable — generated test cases using Offline Smart Mode.',
        'warning'
      );
      addAuditEntry('CREATE', 'AI Generator', `Generated ${generatedTestCases.length} test cases (Offline Smart fallback)`);
    } catch (fallbackErr) {
      showErrorSection(err.message || 'Failed to call Gemini API. Please check your key or connection.');
      showToast('Failed to generate test cases. See error details below.', 'error');
    }
  } finally {
    setGeneratingState(false);
  }
}


// ============ OFFLINE SMART GENERATOR ============

function generateTestCasesLocally(note) {
  const isArabic = typeof getCurrentLanguage === 'function' ? getCurrentLanguage() === 'ar' : false;
  const cleanNote = (note || '').replace(/\r\n/g, '\n').trim();
  const lines = cleanNote.split(/\n+/).map(l => l.trim()).filter(Boolean);
  const sentences = cleanNote
    .split(/(?<=[.!?\n])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 5);

  const terms = Array.from(new Set(
    (cleanNote.match(/\b[A-Z][a-zA-Z0-9_-]{2,}\b/g) || [])
      .filter(w => !['The', 'For', 'And', 'With', 'From', 'That', 'This', 'Supported', 'Test', 'Case', 'Steps', 'Expected', 'Result', 'Preconditions'].includes(w))
  )).slice(0, 6);

  const primarySubject = terms.slice(0, 3).join(' / ') || (lines[0] || (isArabic ? 'الميزة المطلوبة' : 'UAT Feature')).slice(0, 60);

  const explicitSteps = lines
    .filter(l => /^\d+[.)]\s+/.test(l))
    .map(l => l.replace(/^\d+[.)]\s+/, '').trim());

  const optionMatch = cleanNote.match(/(?:are|include|options?:?|modes?:?|types?:?)\s+([A-Za-z0-9_ ,\-]+(?:,\s*(?:and\s+)?[A-Za-z0-9_ \-]+)+)/i);
  const detectedOptions = optionMatch
    ? optionMatch[1].split(/,|\band\b/i).map(s => s.trim()).filter(s => s.length > 1 && s.length < 30)
    : [];

  const mainSummary = sentences[0] || cleanNote.slice(0, 120);
  const secondaryClause = sentences.find(s => /unchanged|remain|except|fallback|default|pos/i.test(s)) || sentences[1] || '';

  if (isArabic) {
    return [
      {
        id: 'TC-AI-001',
        title: `التحقق من المسار الأساسي لـ ${primarySubject}`,
        type: 'Positive',
        priority: 'High',
        steps: explicitSteps.length >= 2
          ? explicitSteps
          : [
              `الدخول إلى شاشة إعدادات / تنفيذ ${terms[0] || 'الميزة المطلوبة'} في البورتال.`,
              `إدخال البيانات والإعدادات الصحيحة حسب الملاحظة: "${mainSummary.slice(0, 110)}"`,
              `حفظ أو تنفيذ العملية وإجراء تجربة كاملة.`,
              `مراجعة النتيجة وحالة السجل وتحديث البيانات في النظام.`
            ],
        expected_result: `يقبل النظام الإعدادات والعملية بنجاح لـ ${primarySubject} دون أخطاء، وتظهر النتيجة محدثة بدقة.`
      },
      {
        id: 'TC-AI-002',
        title: detectedOptions.length >= 2
          ? `التحقق من جميع الخيارات المدعومة (${detectedOptions.slice(0, 4).join('، ')})`
          : `التحقق من رسائل الخطأ عند إدخال بيانات غير صالحة لـ ${terms[0] || 'الحقل'}`,
        type: detectedOptions.length >= 2 ? 'Positive' : 'Negative',
        priority: 'High',
        steps: detectedOptions.length >= 2
          ? [
              `فتح شاشة إعدادات ${terms[0] || 'الميزة'}.`,
              ...detectedOptions.slice(0, 4).map(opt => `اختيار وحفظ الخيار "${opt}" ثم تنفيذ عملية تجريبية للتأكد من تطبيقه.`),
              `التأكد من تطابق كل خيار مع قواعد العمل المطلوبة.`
            ]
          : [
              `الدخول إلى شاشة ${terms[0] || 'الميزة المطلوبة'}.`,
              `ترك الحقول الإلزامية فارغة أو إدخال قيم غير صالحة.`,
              `الضغط على زر الحفظ أو التنفيذ.`
            ],
        expected_result: detectedOptions.length >= 2
          ? `يتم حفظ وتطبيق كل خيار من الخيارات المدعومة (${detectedOptions.slice(0, 4).join('، ')}) بشكل سليم.`
          : `يمنع النظام تنفيذ العملية ويعرض رسالة تنبيه واضحة دون التأثير على البيانات المحفوظة.`
      },
      {
        id: 'TC-AI-003',
        title: `التحقق من رفض الإعدادات غير المدعومة أو المتعارضة لـ ${primarySubject}`,
        type: 'Negative',
        priority: 'Medium',
        steps: [
          `محاولة إرسال إعداد أو قيمة غير مدعومة لـ ${terms[0] || 'الميزة'}.`,
          `مراقبة استجابة النظام ورسالة الخطأ الظاهرة.`,
          `إعادة تحميل الصفحة للتأكد من عدم حفظ أي بيانات غير مكتملة.`
        ],
        expected_result: `يرفض النظام الإعداد غير الصالح مع إظهار رسالة خطأ مناسبة والحفاظ على الحالة السابقة سليمة.`
      },
      {
        id: 'TC-AI-004',
        title: secondaryClause
          ? `التحقق من السلوك الافتراضي / عدم تأثر الوظائف الأخرى: ${secondaryClause.slice(0, 65)}`
          : `التحقق من الحالات الحدية (Edge Cases) لـ ${primarySubject}`,
        type: 'Edge',
        priority: 'Medium',
        steps: [
          `تجهيز سيناريو الحالة الحدية أو الافتراضية (${secondaryClause ? secondaryClause.slice(0, 90) : 'القيم الحدية أو الإعداد الافتراضي'}).`,
          `تنفيذ العملية من البداية للنهاية.`,
          `مقارنة النتيجة الفعلية بالسلوك المتوقع في المتطلبات.`
        ],
        expected_result: secondaryClause
          ? `يبقى السلوك الافتراضي / الأساسي كما هو دون تغيير (${secondaryClause.slice(0, 100)}).`
          : `يتعامل النظام مع القيم الحدية بسلاسة دون أخطاء أو توقف.`
      }
    ];
  }

  return [
    {
      id: 'TC-AI-001',
      title: `Verify primary flow for ${primarySubject}`,
      type: 'Positive',
      priority: 'High',
      steps: explicitSteps.length >= 2
        ? explicitSteps
        : [
            `Navigate to the ${terms[0] || 'target'} configuration / transaction screen in the portal.`,
            `Configure valid parameters according to requirement: "${mainSummary.slice(0, 110)}"`,
            `Save / submit the operation and trigger a test execution.`,
            `Verify the response, status, and updated record in the portal.`
          ],
      expected_result: `System accepts the valid configuration/action for ${primarySubject}, completes without errors, and reflects the updated behavior accurately.`
    },
    {
      id: 'TC-AI-002',
      title: detectedOptions.length >= 2
        ? `Verify all supported options (${detectedOptions.slice(0, 4).join(', ')})`
        : `Verify validation & error handling for invalid ${terms[0] || 'input'}`,
      type: detectedOptions.length >= 2 ? 'Positive' : 'Negative',
      priority: 'High',
      steps: detectedOptions.length >= 2
        ? [
            `Open the ${terms[0] || 'feature'} configuration screen.`,
            ...detectedOptions.slice(0, 4).map(opt => `Select and save option "${opt}", then execute a sample flow to confirm behavior.`),
            `Confirm each configured option applies as per business rules.`
          ]
        : [
            `Navigate to the ${terms[0] || 'target'} screen.`,
            `Leave required fields empty or enter invalid/unsupported values.`,
            `Attempt to save or submit the form.`
          ],
      expected_result: detectedOptions.length >= 2
        ? `Each supported option (${detectedOptions.slice(0, 4).join(', ')}) saves cleanly and enforces its respective business logic.`
        : `System blocks submission and displays a clear validation error message without corrupting existing data.`
    },
    {
      id: 'TC-AI-003',
      title: `Verify negative handling for unauthorized or invalid ${primarySubject} configuration`,
      type: 'Negative',
      priority: 'Medium',
      steps: [
        `Attempt to submit an unsupported or conflicting configuration for ${terms[0] || 'the feature'}.`,
        `Observe API/UI response and error logging.`,
        `Reload the page and verify no partial or invalid state was persisted.`
      ],
      expected_result: `System rejects the invalid configuration with an appropriate error message and preserves the previous valid state.`
    },
    {
      id: 'TC-AI-004',
      title: secondaryClause
        ? `Verify regression / fallback behavior: ${secondaryClause.slice(0, 75)}`
        : `Verify boundary conditions and edge cases for ${primarySubject}`,
      type: 'Edge',
      priority: 'Medium',
      steps: [
        `Set up the boundary / fallback scenario (${secondaryClause ? secondaryClause.slice(0, 90) : 'minimum/maximum allowed values or default level'}).`,
        `Execute the transaction or workflow end-to-end.`,
        `Compare actual behavior against existing baseline / legacy rules.`
      ],
      expected_result: secondaryClause
        ? `Baseline / fallback behavior remains intact as specified (${secondaryClause.slice(0, 100)}).`
        : `System handles boundary values gracefully without truncation, rounding errors, or crashes.`
    }
  ];
}

// ============ UI HELPERS ============

function setGeneratingState(loading) {
  isGenerating = loading;
  const btn = document.getElementById('genSubmitBtn');
  const skeleton = document.getElementById('genSkeletonLoader');
  const results = document.getElementById('genResultsSection');

  if (btn) {
    btn.disabled = loading;
    if (loading) {
      btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> <span>${typeof t === 'function' ? t('gen.generatingBtn') : 'Generating Test Cases...'}</span>`;
    } else {
      btn.innerHTML = `<i class="fas fa-wand-magic-sparkles"></i> <span>${typeof t === 'function' ? t('gen.submitBtn') : 'Generate Test Cases ✨'}</span>`;
    }
  }

  if (skeleton) {
    if (loading) skeleton.classList.remove('hidden');
    else skeleton.classList.add('hidden');
  }

  if (results && loading) {
    results.classList.add('hidden');
  }
}

function showErrorSection(msg) {
  const errBox = document.getElementById('genErrorSection');
  const errMsg = document.getElementById('genErrorMessage');
  if (errBox && errMsg) {
    errMsg.textContent = msg;
    errBox.classList.remove('hidden');
  }
}

function hideErrorSection() {
  const errBox = document.getElementById('genErrorSection');
  if (errBox) errBox.classList.add('hidden');
}


function syncGeneratedCasesLanguage() {
  if (!Array.isArray(generatedTestCases) || !generatedTestCases.length) return;
  if (typeof currentUatNote === 'string' && currentUatNote.trim().length >= 10) {
    if (window._lastGenMode === 'ai' && getGeminiApiKey()) {
      handleGenerateTestCases();
      return;
    }
    generatedTestCases = generateTestCasesLocally(currentUatNote);
  }
  renderGeneratedCards();
}

function renderGeneratedCards() {
  const results = document.getElementById('genResultsSection');
  const container = document.getElementById('genCardsContainer');
  const countBadge = document.getElementById('genCountBadge');

  if (!results || !container) return;

  const isArabic = typeof getCurrentLanguage === 'function' ? getCurrentLanguage() === 'ar' : false;
  const tr = typeof t === 'function' ? t : (k) => k;

  if (countBadge) {
    const casesWord = tr('gen.casesCount');
    countBadge.textContent = `${generatedTestCases.length} ${casesWord !== 'gen.casesCount' ? casesWord : (isArabic ? 'حالات' : 'cases')}`;
  }

  const stepsLabel = tr('gen.testSteps') !== 'gen.testSteps' ? tr('gen.testSteps') : (isArabic ? 'خطوات الاختبار:' : 'Test Steps:');
  const expectedLabel = tr('gen.expectedResult') !== 'gen.expectedResult' ? tr('gen.expectedResult') : (isArabic ? 'النتيجة المتوقعة' : 'Expected Result');

  const typeMapAr = { positive: 'إيجابية', negative: 'سلبية', edge: 'حدية' };
  const prioMapAr = { high: 'عالية', critical: 'حرجة', medium: 'متوسطة', low: 'منخفضة' };

  container.innerHTML = generatedTestCases.map(tc => {
    const tLow = (tc.type || '').toLowerCase();
    const pLow = (tc.priority || '').toLowerCase();
    const typeClass = tLow === 'positive' ? 'badge-passed' :
                      tLow === 'negative' ? 'badge-failed' : 'badge-pending';

    const prioClass = pLow === 'high' || pLow === 'critical' ? 'badge-high' :
                      pLow === 'medium' ? 'badge-medium' : 'badge-low';

    const typeLabel = isArabic ? (typeMapAr[tLow] || tc.type) : tc.type;
    const prioLabel = isArabic ? (prioMapAr[pLow] || tc.priority) : tc.priority;

    return `
      <div class="ai-tc-card">
        <div class="ai-tc-header">
          <span class="ai-tc-id">${tc.id}</span>
          <div class="ai-tc-badges">
            <span class="badge ${typeClass}">${typeLabel}</span>
            <span class="badge ${prioClass}">${prioLabel}</span>
          </div>
        </div>

        <h4 class="ai-tc-title">${tc.title}</h4>

        <div class="ai-tc-steps-box">
          <span class="ai-tc-section-title">${stepsLabel}</span>
          <ol class="ai-tc-steps">
            ${tc.steps.map(s => `<li>${s}</li>`).join('')}
          </ol>
        </div>

        <div class="ai-tc-expected-box">
          <span class="ai-tc-expected-label"><i class="fas fa-circle-check"></i> ${expectedLabel}</span>
          <p class="ai-tc-expected-text">${tc.expected_result}</p>
        </div>
      </div>
    `;
  }).join('');

  results.classList.remove('hidden');
}

// ============ EXPORT & SAVE ============

function copyGeneratedJSON() {
  if (!generatedTestCases.length) return;
  navigator.clipboard.writeText(JSON.stringify(generatedTestCases, null, 2)).then(() => {
    showToast('JSON copied to clipboard!', 'success');
  }).catch(() => {
    showToast('Failed to copy to clipboard', 'error');
  });
}

function exportGeneratedCSV() {
  if (!generatedTestCases.length) return;
  const data = generatedTestCases.map(tc => ({
    ID: tc.id,
    Title: tc.title,
    Type: tc.type,
    Priority: tc.priority,
    Steps: tc.steps.join(' | '),
    ExpectedResult: tc.expected_result
  }));

  exportCSV(data, `generated_test_cases_${Date.now()}.csv`);
}

function saveGeneratedToUATList() {
  if (!generatedTestCases.length) return;

  const currentU = currentUser() || { id: 'user-super', name: 'Mohamed Medhat' };
  const baseCount = DB.testCases.length;

  const mapped = generatedTestCases.map((tc, idx) => ({
    id: `TC-${String(baseCount + idx + 1).padStart(3, '0')}`,
    title: tc.title,
    module: 'AI Generated',
    priority: tc.priority,
    status: 'Pending',
    assignedTo: currentU.id,
    description: `Generated from UAT note: "${currentUatNote.slice(0, 100)}..."`,
    preconditions: 'Environment: UAT. Created via Note to Test Case Generator.',
    steps: tc.steps,
    expectedResult: tc.expected_result,
    actualResult: '',
    environment: 'UAT',
    version: '2.4.0',
    createdBy: currentU.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }));

  // Append to DB
  DB.testCases = [...mapped, ...DB.testCases];
  saveDB();

  addAuditEntry('CREATE', 'Test Case', `Saved ${mapped.length} AI-generated test cases to UAT list`);
  showToast(`Saved ${mapped.length} test cases to UAT list!`, 'success');
  updateBadges();

  if (typeof renderTestCases === 'function') {
    renderTestCases();
  }
}

// ============ INIT ============

function initGeneratorPage() {
  const btn = document.getElementById('genSubmitBtn');
  if (btn) {
    btn.addEventListener('click', handleGenerateTestCases);
  }

  const retryBtn = document.getElementById('genRetryBtn');
  if (retryBtn) {
    retryBtn.addEventListener('click', handleGenerateTestCases);
  }

  const keyBtn = document.getElementById('genApiKeyBtn');
  if (keyBtn) {
    keyBtn.addEventListener('click', openApiKeyModal);
  }

  const copyBtn = document.getElementById('genCopyJsonBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', copyGeneratedJSON);
  }

  const exportBtn = document.getElementById('genExportCsvBtn');
  if (exportBtn) {
    exportBtn.addEventListener('click', exportGeneratedCSV);
  }

  const saveBtn = document.getElementById('genSaveUatBtn');
  if (saveBtn) {
    saveBtn.addEventListener('click', saveGeneratedToUATList);
  }

  const refreshBtn = document.getElementById('genRefreshModelsBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      fetchAndPopulateModels(getGeminiApiKey(), true);
      showToast('Refreshing model list...', 'info');
    });
  }

  // Sample Test Case Loader
  const sampleBtn = document.getElementById('genSampleTcBtn');
  if (sampleBtn) {
    sampleBtn.addEventListener('click', () => {
      const isArabic = typeof getCurrentLanguage === 'function' ? getCurrentLanguage() === 'ar' : false;
      const sampleText = isArabic 
        ? `حالة اختبار: التحقق من تحويل الأموال عبر محفظة الأهلي ممكن الإلكترونية
الشروط المسبقة: رصيد المحفظة لا يقل عن 500 جنيه والمستخدم مسجل دخول
الخطوات:
1. الدخول على قسم التحويلات من الشاشة الرئيسية
2. اختيار تحويل إلى محفظة إلكترونية أخرى
3. إدخال رقم هاتف المستلم (01012345678) ومبلغ التحويل 500 جنيه
4. الضغط على زر "تأكيد التحويل"
5. إدخال كود الـ OTP المكون من 6 أرقام
النتيجة المتوقعة:
ظهور رسالة تأكيد بنجاح العملية مع رقم المعاملة المرجعي، وخصم المبلغ من الرصيد فوراً، وإرسال إشعار SMS لكل من المرسل والمستلم.`
        : `Test Case: Verify wallet-to-wallet transfer via Al Ahly Momkn mobile app
Preconditions: Sender has an active wallet with at least 500 EGP balance and valid session
Steps:
1. Navigate to "Wallet Transfers" from main dashboard
2. Select "Transfer to Another Wallet"
3. Enter recipient mobile number (01012345678) and amount of 500 EGP
4. Click "Review & Confirm Transfer"
5. Enter the 6-digit OTP received via SMS
Expected Result:
Transaction succeeds immediately with unique Reference ID displayed on receipt screen, sender wallet balance decreases by 500 EGP, and SMS confirmation is sent to both parties.`;

      const input = document.getElementById('uatNoteInput');
      if (input) {
        input.value = sampleText;
        input.dispatchEvent(new Event('input'));
        input.focus();
        showToast(isArabic ? 'تم إدراج نموذج حالة الاختبار بنجاح' : 'Sample test case inserted successfully', 'info');
      }
    });
  }

  // Clear button
  const clearBtn = document.getElementById('genClearNoteBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      const input = document.getElementById('uatNoteInput');
      if (input) {
        input.value = '';
        input.dispatchEvent(new Event('input'));
        input.focus();
      }
    });
  }

  const noteInput = document.getElementById('uatNoteInput');
  const charCounter = document.getElementById('genCharCount');
  if (noteInput && charCounter) {
    noteInput.addEventListener('input', () => {
      const len = noteInput.value.trim().length;
      charCounter.textContent = `${len} chars (min 10)`;
      if (len > 0 && len < 10) {
        charCounter.style.color = 'var(--danger)';
      } else {
        charCounter.style.color = 'var(--text-muted)';
      }
    });
  }

  updateApiKeyButtonState();

  // Fetch and populate models on page init
  const apiKey = getGeminiApiKey();
  fetchAndPopulateModels(apiKey);
}
