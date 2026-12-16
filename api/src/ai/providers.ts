import { config } from '../config';

export interface ChatTurn { role: 'user' | 'assistant'; content: string; }
export interface LlmProvider { name: string; complete(system: string, turns: ChatTurn[]): Promise<string>; }

class GeminiProvider implements LlmProvider {
  name = 'gemini';
  async complete(system: string, turns: ChatTurn[]) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.ai.geminiModel}:generateContent`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': config.ai.geminiKey! },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: turns.map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.content }] })),
        generationConfig: { temperature: 0.2, maxOutputTokens: 700 },
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) throw new Error(`Gemini ${res.status}`);
    const j: any = await res.json();
    return (j.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text).join('').trim();
  }
}

class GroqProvider implements LlmProvider {
  name = 'groq';
  async complete(system: string, turns: ChatTurn[]) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${config.ai.groqKey}` },
      body: JSON.stringify({ model: config.ai.groqModel, temperature: 0.2, max_tokens: 700, messages: [{ role: 'system', content: system }, ...turns] }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) throw new Error(`Groq ${res.status}`);
    const j: any = await res.json();
    return (j.choices?.[0]?.message?.content ?? '').trim();
  }
}

/** Picks a provider from env. Returns null for demo mode (no key configured). */
export function pickProvider(): LlmProvider | null {
  const { provider, geminiKey, groqKey } = config.ai;
  if (provider === 'demo') return null;
  if ((provider === 'gemini' || provider === 'auto') && geminiKey) return new GeminiProvider();
  if ((provider === 'groq' || provider === 'auto') && groqKey) return new GroqProvider();
  return null;
}
