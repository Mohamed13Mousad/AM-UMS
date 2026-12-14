// =====================================================
// AI NOTE TO TEST CASE GENERATOR MODULE (Dynamic Models)
// =====================================================

let generatedTestCases = [];
let isGenerating = false;
let currentUatNote = '';
let availableModels = [];

const DEFAULT_GEMINI_KEY = 'AQ.Ab8RN6JFasHrsnGBXwfS5BAIRMty0R1RRZxiIYx45d_eCAeGrw';
const MODELS_CACHE_KEY = 'gemini_models_cache_v2';
const MODELS_CACHE_TTL = 30 * 60 * 1000; // 30 mins
const SELECTED_MODEL_KEY = 'gemini_selected_model_v2';

const DEFAULT_MODELS = [
  { id: 'gemini-3-flash-preview', displayName: 'gemini-3-flash-preview (Recommended)' },
  { id: 'gemini-3.1-flash-lite', displayName: 'gemini-3.1-flash-lite (Fast & Resilient)' }
];

// ============ API KEY MANAGEMENT ============

function getGeminiApiKey() {
  const custom = localStorage.getItem('gemini_api_key');
  if (custom && custom.trim() && !custom.includes('...') && custom.length > 20) {
    return custom.trim();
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
    btn.innerHTML = '<i class="fas fa-key text-success"></i> <span>API Key Configured</span>';
  } else {
    btn.innerHTML = '<i class="fas fa-key"></i> <span>Set Gemini API Key</span>';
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

  // 2. Try direct Google API
  try {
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

  // Filter out any discontinued models
  const validModels = models.filter(m => !m.id.includes('2.5-pro') && !m.id.includes('2.5-flash'));
  const listToUse = validModels.length ? validModels : DEFAULT_MODELS;

  let savedModel = localStorage.getItem(SELECTED_MODEL_KEY);
  if (savedModel && (savedModel.includes('2.5-pro') || savedModel.includes('2.5-flash'))) {
    savedModel = null;
    localStorage.removeItem(SELECTED_MODEL_KEY);
  }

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
  if (select && select.value && !select.value.includes('2.5-pro') && !select.value.includes('2.5-flash')) {
    return select.value;
  }
  const saved = localStorage.getItem(SELECTED_MODEL_KEY);
  if (saved && !saved.includes('2.5-pro') && !saved.includes('2.5-flash')) {
    return saved;
  }
  return 'gemini-3-flash-preview';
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
  if (!apiKey) {
    openApiKeyModal();
    showToast('Please provide your Gemini API Key first.', 'warning');
    return;
  }

  const selectedModel = getSelectedModel();
  if (!selectedModel) {
    showToast('Please select a model first.', 'error');
    return;
  }

  setGeneratingState(true);
  hideErrorSection();

  const systemPrompt = "You are a Senior QA Engineer. Convert the user's note into 3-5 professional UAT test cases. The user note can be in Arabic or English, but your output MUST be in English and in valid JSON array. Each object must have: id, title, type (Positive/Negative/Edge), priority (High/Medium/Low), steps (array of strings), expected_result (string). Return ONLY JSON.";

  // Build candidate models queue starting with the user's selection, prioritizing verified working models
  const fallbackCandidates = ['gemini-3-flash-preview', 'gemini-3.1-flash-lite'];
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

    renderGeneratedCards();
    showToast(`Generated ${generatedTestCases.length} test cases using ${usedModel}!`, 'success');
    addAuditEntry('CREATE', 'AI Generator', `Generated ${generatedTestCases.length} test cases from UAT note using ${usedModel}`);
  } catch (err) {
    console.error('Gemini error:', err);
    // If the error was due to an invalid API key, clear the corrupted custom key from localStorage
    if (/API key not valid|API_KEY_INVALID/i.test(err.message || '')) {
      localStorage.removeItem('gemini_api_key');
      updateApiKeyButtonState();
    }
    showErrorSection(err.message || 'Failed to call Gemini API. Please check your key or connection.');
    showToast('Failed to generate test cases. See error details below.', 'error');
  } finally {
    setGeneratingState(false);
  }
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
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Generating Test Cases...</span>';
    } else {
      btn.innerHTML = '<i class="fas fa-wand-magic-sparkles"></i> <span>Generate Test Cases ✨</span>';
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

function renderGeneratedCards() {
  const results = document.getElementById('genResultsSection');
  const container = document.getElementById('genCardsContainer');
  const countBadge = document.getElementById('genCountBadge');

  if (!results || !container) return;

  if (countBadge) countBadge.textContent = `${generatedTestCases.length} cases`;

  container.innerHTML = generatedTestCases.map(tc => {
    const typeClass = tc.type.toLowerCase() === 'positive' ? 'badge-passed' :
                      tc.type.toLowerCase() === 'negative' ? 'badge-failed' : 'badge-pending';

    const prioClass = tc.priority.toLowerCase() === 'high' || tc.priority.toLowerCase() === 'critical' ? 'badge-high' :
                      tc.priority.toLowerCase() === 'medium' ? 'badge-medium' : 'badge-low';

    return `
      <div class="ai-tc-card">
        <div class="ai-tc-header">
          <span class="ai-tc-id">${tc.id}</span>
          <div class="ai-tc-badges">
            <span class="badge ${typeClass}">${tc.type}</span>
            <span class="badge ${prioClass}">${tc.priority}</span>
          </div>
        </div>

        <h4 class="ai-tc-title">${tc.title}</h4>

        <div class="ai-tc-steps-box">
          <span class="ai-tc-section-title">Test Steps:</span>
          <ol class="ai-tc-steps">
            ${tc.steps.map(s => `<li>${s}</li>`).join('')}
          </ol>
        </div>

        <div class="ai-tc-expected-box">
          <span class="ai-tc-expected-label"><i class="fas fa-circle-check"></i> Expected Result</span>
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
  if (apiKey) {
    fetchAndPopulateModels(apiKey);
  }
}
