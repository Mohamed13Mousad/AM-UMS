import React, { useState, useEffect } from 'react';

export interface TestCase {
  id: string;
  title: string;
  type: 'Positive' | 'Negative' | 'Edge' | string;
  priority: 'High' | 'Medium' | 'Low' | string;
  steps: string[];
  expected_result: string;
}

interface NoteToTestCaseGeneratorProps {
  apiKey?: string;
  onSaveToUATList?: (testCases: TestCase[]) => void;
}

export const NoteToTestCaseGenerator: React.FC<NoteToTestCaseGeneratorProps> = ({
  apiKey: initialApiKey,
  onSaveToUATList,
}) => {
  const [note, setNote] = useState<string>('');
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' | 'info' } | null>(null);
  const [apiKey, setApiKey] = useState<string>(
    initialApiKey ||
    (typeof process !== 'undefined' && process.env?.REACT_APP_GEMINI_API_KEY) ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_GEMINI_API_KEY) ||
    'AQ.Ab8RN6JYJwo-b8GvrnkE4Z-Tzr4-CkZOOkI4L8hhYDIzdkEhMA'
  );
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);

  // Load API key from localStorage if available
  useEffect(() => {
    if (!apiKey && typeof window !== 'undefined') {
      const stored = localStorage.getItem('gemini_api_key');
      if (stored) setApiKey(stored);
    }
  }, [apiKey]);

  const showToast = (message: string, type: 'error' | 'success' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSaveApiKey = (key: string) => {
    const trimmed = key.trim();
    setApiKey(trimmed);
    if (typeof window !== 'undefined') {
      localStorage.setItem('gemini_api_key', trimmed);
    }
    setShowKeyModal(false);
    showToast('Gemini API Key saved successfully!', 'success');
  };

  const generateTestCases = async () => {
    // 1. Validation
    if (!note.trim() || note.trim().length < 10) {
      showToast('Please enter a descriptive UAT note with at least 10 characters.', 'error');
      return;
    }

    const effectiveKey = apiKey.trim() || (typeof window !== 'undefined' ? localStorage.getItem('gemini_api_key') || '' : '');
    if (!effectiveKey) {
      setShowKeyModal(true);
      showToast('Please provide your Gemini API Key to proceed.', 'error');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const systemPrompt = "You are a Senior QA Engineer. Convert the user's note into 3-5 professional UAT test cases. The user note can be in Arabic or English, but your output MUST be in English and in valid JSON array. Each object must have: id, title, type (Positive/Negative/Edge), priority (High/Medium/Low), steps (array of strings), expected_result (string). Return ONLY JSON.";

    const modelsToTry = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-2.5-flash'];
    let lastError: any = null;
    let parsed: TestCase[] | null = null;

    for (const modelName of modelsToTry) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${effectiveKey}`;
        const payload = {
          contents: [
            {
              parts: [
                {
                  text: `${systemPrompt}\n\nUser Note:\n"""${note.trim()}"""`
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json"
          }
        };

        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData?.error?.message || `Request failed with status ${response.status}`);
        }

        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) throw new Error('No content returned from Gemini API.');

        let cleanedJson = rawText.trim();
        let cleanedJson = (rawText || '').trim();

        if (cleanedJson.includes('```')) {
          const fenceMatch = cleanedJson.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
          if (fenceMatch && fenceMatch[1]) {
            cleanedJson = fenceMatch[1].trim();
          }
        }

        const firstBracket = cleanedJson.indexOf('[');
        const lastBracket = cleanedJson.lastIndexOf(']');
        if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
          cleanedJson = cleanedJson.slice(firstBracket, lastBracket + 1).trim();
        }

        const parsedJson = JSON.parse(cleanedJson);
        if (Array.isArray(parsedJson) && parsedJson.length > 0) {
          parsed = parsedJson;
          break;
        }
      } catch (err) {
        lastError = err;
      }
    }

    if (!parsed || !Array.isArray(parsed)) {
      throw lastError || new Error('Failed to generate test cases with available models.');
    }

      // Ensure IDs format
      const formatted = parsed.map((tc, index) => ({
        id: tc.id || `TC-AI-${String(index + 1).padStart(3, '0')}`,
        title: tc.title || 'Untitled Test Case',
        type: tc.type || 'Positive',
        priority: tc.priority || 'Medium',
        steps: Array.isArray(tc.steps) ? tc.steps : [String(tc.steps)],
        expected_result: tc.expected_result || 'Expected behavior matches requirement'
      }));

      setTestCases(formatted);
      showToast(`Successfully generated ${formatted.length} test cases!`, 'success');
    } catch (err: any) {
      console.error('Gemini Generation Error:', err);
      setErrorMessage(err.message || 'Failed to generate test cases. Please check your API key or network.');
      showToast('Generation failed. Please review error details.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyJSON = () => {
    if (!testCases.length) return;
    navigator.clipboard.writeText(JSON.stringify(testCases, null, 2));
    showToast('JSON copied to clipboard!', 'success');
  };

  const handleExportCSV = () => {
    if (!testCases.length) return;
    const headers = ['ID', 'Title', 'Type', 'Priority', 'Steps', 'Expected Result'];
    const rows = testCases.map(tc => [
      `"${tc.id}"`,
      `"${tc.title.replace(/"/g, '""')}"`,
      `"${tc.type}"`,
      `"${tc.priority}"`,
      `"${tc.steps.join(' | ').replace(/"/g, '""')}"`,
      `"${tc.expected_result.replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `uat_generated_testcases_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Exported test cases to CSV!', 'success');
  };

  const handleSaveToUATList = () => {
    if (!testCases.length) return;

    if (onSaveToUATList) {
      onSaveToUATList(testCases);
    } else if (typeof window !== 'undefined') {
      // Direct LocalStorage integration with Al Ahly Momkn UAT Database
      try {
        const stored = localStorage.getItem('aam_uat_db');
        if (stored) {
          const db = JSON.parse(stored);
          const mapped = testCases.map((tc, idx) => ({
            id: `TC-${String((db.testCases?.length || 0) + idx + 1).padStart(3, '0')}`,
            title: tc.title,
            module: 'AI Generated',
            priority: tc.priority,
            status: 'Pending',
            assignedTo: 'user-super',
            description: `Generated from UAT note: ${note.slice(0, 80)}...`,
            preconditions: 'Environment: UAT. AI test case specification.',
            steps: tc.steps,
            expectedResult: tc.expected_result,
            actualResult: '',
            environment: 'UAT',
            version: 'AI-1.0',
            createdBy: 'user-super',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }));

          db.testCases = [...mapped, ...(db.testCases || [])];
          localStorage.setItem('aam_uat_db', JSON.stringify(db));
        }
      } catch (e) {
        console.error('Error saving to local storage:', e);
      }
    }

    showToast(`Saved ${testCases.length} test cases to UAT list!`, 'success');
  };

  const getTypeBadgeClass = (type: string) => {
    switch (type.toLowerCase()) {
      case 'positive':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800';
      case 'negative':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800';
      case 'edge':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800';
      default:
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800';
    }
  };

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high':
      case 'critical':
        return 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border-red-300 dark:border-red-800';
      case 'medium':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800';
      case 'low':
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border-gray-300';
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border text-sm font-medium transition-all duration-300 ${
            toast.type === 'error'
              ? 'bg-rose-50 text-rose-900 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800'
              : toast.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800'
              : 'bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800'
          }`}
        >
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-lg text-xl">
              ✨
            </span>
            <h2 className="text-2xl font-bold tracking-tight">AI Note to Test Case Generator</h2>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Transform free-form notes or bug reports (Arabic / English) into professional UAT test cases powered by Gemini 1.5 Flash.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowKeyModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          <span>🔑</span>
          <span>{apiKey ? 'API Key Configured' : 'Set Gemini API Key'}</span>
        </button>
      </div>

      {/* Main Input Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <label htmlFor="uat-note-input" className="block text-sm font-semibold mb-2 text-slate-800 dark:text-slate-200">
            Test Case <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <textarea
              id="uat-note-input"
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Test Case..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 transition"
            />
            <div className="flex justify-between items-center text-xs text-slate-400 mt-1 px-1">
              <span>Supports Arabic & English</span>
              <span className={note.trim().length > 0 && note.trim().length < 10 ? 'text-rose-500 font-medium' : ''}>
                {note.trim().length} chars (min 10)
              </span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Gemini 1.5 Flash Model</span>
          </div>

          <button
            type="button"
            onClick={generateTestCases}
            disabled={isLoading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 active:scale-[0.98] transition shadow-md shadow-blue-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <span>Generating Test Cases...</span>
              </>
            ) : (
              <>
                <span>Generate Test Cases ✨</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error State with Retry Button */}
      {errorMessage && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-rose-900 dark:text-rose-200">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚠️</span>
            <div>
              <p className="font-semibold">Generation Failed</p>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">{errorMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={generateTestCases}
            className="px-4 py-1.5 rounded-lg bg-rose-600 text-white font-medium text-xs hover:bg-rose-700 transition shrink-0"
          >
            Retry Generation 🔄
          </button>
        </div>
      )}

      {/* Skeleton Loading State */}
      {isLoading && (
        <div className="space-y-4 animate-pulse">
          <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-48"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
                <div className="flex justify-between items-center">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-20"></div>
                  <div className="flex gap-2">
                    <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-full w-16"></div>
                    <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-full w-14"></div>
                  </div>
                </div>
                <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-3/4"></div>
                <div className="space-y-2">
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-full"></div>
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-5/6"></div>
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-2/3"></div>
                </div>
                <div className="h-14 bg-slate-100 dark:bg-slate-800/60 rounded-xl"></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results Section */}
      {!isLoading && testCases.length > 0 && (
        <div className="space-y-5">
          {/* Top Bar for Results */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <span>Generated Test Cases</span>
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                {testCases.length}
              </span>
            </h3>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyJSON}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                <span>📋</span>
                <span>Copy JSON</span>
              </button>

              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                <span>📊</span>
                <span>Export to CSV</span>
              </button>

              <button
                type="button"
                onClick={handleSaveToUATList}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition active:scale-[0.98]"
              >
                <span>💾</span>
                <span>Save to UAT List</span>
              </button>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {testCases.map((tc) => (
              <div
                key={tc.id}
                className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div className="space-y-4">
                  {/* Card Header */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                      {tc.id}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${getTypeBadgeClass(tc.type)}`}>
                        {tc.type}
                      </span>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${getPriorityBadgeClass(tc.priority)}`}>
                        {tc.priority}
                      </span>
                    </div>
                  </div>

                  {/* Title */}
                  <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    {tc.title}
                  </h4>

                  {/* Steps */}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Test Steps
                    </p>
                    <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {tc.steps.map((step, idx) => (
                        <li key={idx} className="leading-relaxed">
                          <span className="ml-1">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                {/* Expected Result in Green Box */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60">
                    <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block mb-1">
                      Expected Result
                    </span>
                    <p className="text-xs text-emerald-900 dark:text-emerald-200 font-medium leading-relaxed">
                      {tc.expected_result}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* API Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-lg font-bold">Configure Gemini API Key</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter your Google AI Gemini API key to enable direct generation using <code>gemini-1.5-flash</code>. Your key is stored locally in your browser.
            </p>
            <div>
              <input
                type="password"
                id="gemini-key-input"
                defaultValue={apiKey}
                placeholder="AIzaSy..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const input = document.getElementById('gemini-key-input') as HTMLInputElement;
                  if (input) handleSaveApiKey(input.value);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition"
              >
                Save Key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NoteToTestCaseGenerator;
