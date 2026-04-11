import { GoogleGenAI } from '@google/genai';

let currentProvider = null;
let currentApiKey = null;
let geminiClient = null;

export const PROVIDERS = [
  {
    id: 'gemini',
    label: 'Google Gemini',
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
    ],
    placeholder: 'AIza...',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    models: [
      { id: 'gpt-4o', label: 'GPT-4o' },
      { id: 'gpt-4o-mini', label: 'GPT-4o Mini' },
      { id: 'gpt-4.1', label: 'GPT-4.1' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1 Mini' },
    ],
    placeholder: 'sk-...',
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    models: [
      { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
      { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' },
    ],
    placeholder: 'sk-ant-...',
    note: 'Requires a CORS proxy in browser. Use a proxy URL as the key prefix if needed.',
  },
];

export function initGemini(apiKey, provider = 'gemini') {
  currentApiKey = apiKey;
  currentProvider = provider;
  if (provider === 'gemini') {
    geminiClient = new GoogleGenAI({ apiKey });
  }
}

// ── Gemini streaming ──
async function* streamGemini(messages, systemPrompt, model) {
  if (!geminiClient) throw new Error('Gemini not initialized.');

  const contents = messages.map((m) => ({
    role: m.role === 'ai' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const response = await geminiClient.models.generateContentStream({
    model: model || 'gemini-2.5-flash',
    config: { systemInstruction: systemPrompt },
    contents,
  });

  for await (const chunk of response) {
    if (chunk.text) yield chunk.text;
  }
}

// ── OpenAI streaming ──
async function* streamOpenAI(messages, systemPrompt, model) {
  const body = {
    model: model || 'gpt-4o-mini',
    stream: true,
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages.map((m) => ({
        role: m.role === 'ai' ? 'assistant' : 'user',
        content: m.content,
      })),
    ],
  };

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${currentApiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `OpenAI API error: ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data: ')) continue;
      const data = trimmed.slice(6);
      if (data === '[DONE]') return;
      try {
        const parsed = JSON.parse(data);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) yield content;
      } catch {
        // skip malformed chunks
      }
    }
  }
}

// ── Anthropic Claude streaming ──
async function* streamAnthropic(messages, systemPrompt, model) {
  const body = {
    model: model || 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: systemPrompt,
    stream: true,
    messages: messages.map((m) => ({
      role: m.role === 'ai' ? 'assistant' : 'user',
      content: m.content,
    })),
  };

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': currentApiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Anthropic API error: ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data: ')) continue;
      const data = trimmed.slice(6);
      try {
        const parsed = JSON.parse(data);
        if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
          yield parsed.delta.text;
        }
      } catch {
        // skip
      }
    }
  }
}

// ── Main entry point ──
export async function* streamInterview(messages, systemPrompt, model) {
  if (!currentApiKey) throw new Error('API key not set. Please enter your key in Setup.');

  if (messages.length === 0) {
    throw new Error('No messages to send.');
  }

  switch (currentProvider) {
    case 'openai':
      yield* streamOpenAI(messages, systemPrompt, model);
      break;
    case 'anthropic':
      yield* streamAnthropic(messages, systemPrompt, model);
      break;
    case 'gemini':
    default:
      yield* streamGemini(messages, systemPrompt, model);
      break;
  }
}

// ── Non-streaming for analysis ──
export async function analyzeContent(content, analysisPrompt, model) {
  if (!currentApiKey) throw new Error('API key not set.');

  switch (currentProvider) {
    case 'openai': {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentApiKey}`,
        },
        body: JSON.stringify({
          model: model || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: analysisPrompt },
            { role: 'user', content },
          ],
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || `OpenAI error: ${res.status}`);
      }
      const data = await res.json();
      return data.choices?.[0]?.message?.content || '';
    }
    case 'anthropic': {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': currentApiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: model || 'claude-sonnet-4-20250514',
          max_tokens: 4096,
          system: analysisPrompt,
          messages: [{ role: 'user', content }],
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || `Anthropic error: ${res.status}`);
      }
      const data = await res.json();
      return data.content?.[0]?.text || '';
    }
    case 'gemini':
    default: {
      if (!geminiClient) throw new Error('Gemini not initialized.');
      const response = await geminiClient.models.generateContent({
        model: model || 'gemini-2.5-flash',
        config: { systemInstruction: analysisPrompt },
        contents: content,
      });
      return response.text;
    }
  }
}

// ── Audio transcription (Whisper for OpenAI, Gemini audio input for Gemini) ──
export async function transcribeAudio(audioBlob) {
  if (!currentApiKey) throw new Error('API key not set. Please enter your key in Setup.');

  if (currentProvider === 'openai') {
    const formData = new FormData();
    formData.append('file', audioBlob, 'audio.webm');
    formData.append('model', 'whisper-1');

    const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${currentApiKey}` },
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Transcription failed: ${res.status}`);
    }
    const data = await res.json();
    return data.text || '';
  }

  // Default: use Gemini (supports audio input via inlineData)
  if (!geminiClient) throw new Error('Gemini not initialized.');

  // Convert blob to base64
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      // strip "data:audio/webm;base64," prefix
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.substring(comma + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(audioBlob);
  });

  const mimeType = audioBlob.type || 'audio/webm';

  const response = await geminiClient.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts: [
          { text: 'Transcribe this audio exactly as spoken. Return ONLY the transcription text, nothing else. No explanations, no labels, no quotes.' },
          { inlineData: { mimeType, data: base64 } },
        ],
      },
    ],
  });

  return (response.text || '').trim();
}

export function categorizeError(error) {
  const msg = (error?.message || '').toLowerCase();
  const status = error?.status || error?.httpStatusCode || 0;
  const statusStr = String(status);

  console.error('[Insightful] API Error:', error?.message || error);

  if (msg.includes('api key') || msg.includes('unauthorized') || msg.includes('permission') || msg.includes('invalid x-api-key') || msg.includes('invalid api key') || statusStr === '403' || statusStr === '401') {
    return { type: 'INVALID_KEY', message: 'Invalid API key. Please go back to Setup and check your key.' };
  }
  if (msg.includes('rate') || msg.includes('429') || msg.includes('quota') || msg.includes('resource exhausted') || msg.includes('too many') || statusStr === '429') {
    return { type: 'RATE_LIMIT', message: 'Rate limit reached. Please wait a moment before trying again.' };
  }
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('failed to fetch') || msg.includes('err_network') || msg.includes('timeout') || msg.includes('cors')) {
    return { type: 'NETWORK', message: 'Connection error. Check your internet or try a different provider.' };
  }
  if (msg.includes('safety') || msg.includes('blocked') || msg.includes('filter') || msg.includes('recitation')) {
    return { type: 'SAFETY_FILTER', message: 'Response was filtered for safety. Click Retry to try again.' };
  }
  if (msg.includes('not found') || msg.includes('404') || msg.includes('model')) {
    return { type: 'MODEL_ERROR', message: 'Model not available. Try a different model in Setup.' };
  }
  return { type: 'UNKNOWN', message: `${error?.message || 'Unknown error'}. Check your API key and try again.` };
}
