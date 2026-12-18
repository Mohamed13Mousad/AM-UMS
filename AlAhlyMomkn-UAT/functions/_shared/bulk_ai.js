import { jsonResponse } from './confluence.js';

function cleanJsonArray(rawText) {
  let cleaned = String(rawText || '').trim();
  if (cleaned.includes('```')) {
    const match = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (match && match[1]) cleaned = match[1].trim();
  }
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start !== -1 && end !== -1 && end > start) {
    cleaned = cleaned.slice(start, end + 1);
  }
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) {
    throw new Error('AI response was not a JSON array');
  }
  return parsed;
}

export async function handleBulkAi(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ success: false, message: 'Invalid JSON request body' }, 400);
  }

  const provider = String(body?.provider || 'gemini').trim().toLowerCase();
  const note = String(body?.note || '').trim();
  const project = String(body?.project || 'General').trim() || 'General';
  const count = Math.max(1, Math.min(50, Number(body?.count) || 5));

  if (!note) {
    return jsonResponse({ success: false, message: 'Requirement / UAT note is required.' }, 400);
  }

  const prompt =
    `You are a Senior QA Engineer. Generate exactly ${count} distinct UAT test cases for project "${project}" based on:\n${note}\n` +
    `Return ONLY a valid JSON array of objects with fields: title, priority (Critical/High/Medium/Low), description, preconditions, steps (array of strings), expectedResult (string). No markdown.`;

  if (provider === 'copilot') {
    const endpoint = String(env?.COPILOT_API_URL || '').trim();
    const apiKey = String(env?.COPILOT_API_KEY || '').trim();
    if (!endpoint || !apiKey) {
      return jsonResponse(
        {
          success: false,
          code: 'COPILOT_NOT_CONFIGURED',
          message:
            'Microsoft Copilot requires COPILOT_API_URL and COPILOT_API_KEY secrets in Cloudflare. Use Gemini or Offline Smart Mode instead.',
        },
        400
      );
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: 'Return ONLY valid JSON array of UAT test cases.' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.2,
      }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      return jsonResponse(
        { success: false, message: payload?.error?.message || `Copilot API failed (${res.status})` },
        502
      );
    }
    const content = payload?.choices?.[0]?.message?.content || '';
    const cases = cleanJsonArray(content).slice(0, count);
    return jsonResponse({ success: true, testCases: cases, providerUsed: 'copilot' });
  }

  if (provider !== 'gemini') {
    return jsonResponse({ success: false, message: 'Unsupported AI provider.' }, 400);
  }

  const clientKey = String(body?.apiKey || '').trim();
  const activeKey = clientKey && !clientKey.startsWith('AQ.') ? clientKey : String(env?.GEMINI_API_KEY || '').trim();

  if (!activeKey) {
    return jsonResponse(
      {
        success: false,
        code: 'GEMINI_KEY_MISSING',
        message: 'Gemini API key is not configured. Enter your Gemini API key or use Offline Smart Mode.',
      },
      400
    );
  }

  const model = String(env?.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': activeKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
      }),
    }
  );

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    return jsonResponse(
      { success: false, message: payload?.error?.message || `Gemini API failed (${res.status})` },
      res.status === 400 || res.status === 401 || res.status === 403 ? 400 : 502
    );
  }

  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cases = cleanJsonArray(rawText).slice(0, count);
  return jsonResponse({ success: true, testCases: cases, providerUsed: 'gemini', modelUsed: model });
}
