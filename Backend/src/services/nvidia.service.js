import { config } from '../config/env.js';

export const NVIDIA_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
export const NVIDIA_FALLBACKS = [
  'nvidia/nemotron',
  'nvidia/llama-3.1-nemotron-8b',
  'nvidia/mistral-nemotron',
];

export async function nvidiaChat(messages, { lang = 'en' } = {}) {
  const apiKey = config.nvidia.apiKey;
  const model = config.nvidia.model;

  if (!apiKey) {
    return { reply: '', fallback: true, model: 'faq-fallback' };
  }

  // NVIDIA (OpenAI-compatible) expects { role, content } messages, not the
  // Gemini-style `parts` shape. Map our internal messages accordingly and
  // translate 'assistant' -> 'assistant' (already OpenAI-compatible).
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: m.content,
  }));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(NVIDIA_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: contents,
        temperature: 0.6,
        max_tokens: config.nvidia.maxTokens,
      }),
    });

    clearTimeout(timer);

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`NVIDIA ${res.status}: ${errText}`);
    }

    const data = await res.json();
    const reply = data.choices?.[0]?.message?.content || '';
    return { reply, fallback: false, model };
  } catch (err) {
    console.error('NVIDIA chat error:', err?.message || err);
    return { reply: '', fallback: true, model: 'faq-fallback' };
  } finally {
    clearTimeout(timer);
  }
}