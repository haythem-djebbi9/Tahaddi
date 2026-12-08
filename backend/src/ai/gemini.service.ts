import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class GeminiService {
  private readonly logger = new Logger('GeminiService');
  private client: GoogleGenerativeAI | null = null;
  private modelName: string;

  constructor(private config: ConfigService) {
    const key = this.config.get<string>('GEMINI_API_KEY');
    this.modelName = this.config.get<string>('GEMINI_MODEL') || 'gemini-2.0-flash';
    if (key && key.trim().length > 10) {
      this.client = new GoogleGenerativeAI(key.trim());
      this.logger.log('Gemini AI enabled ✓');
    } else {
      this.logger.warn('GEMINI_API_KEY missing — AI features use local fallback.');
    }
  }

  get enabled() {
    return !!this.client;
  }

  // Fail fast to fallback if the network/API is slow or unreachable.
  private timeoutMs = Number(this.config.get('GEMINI_TIMEOUT_MS')) || 25000;
  private withTimeout<T>(p: Promise<T>): Promise<T> {
    return Promise.race([
      p,
      new Promise<T>((_, rej) => setTimeout(() => rej(new Error('GEMINI_TIMEOUT')), this.timeoutMs)),
    ]);
  }

  /** Low-level: ask Gemini for strict JSON and parse it. Throws on failure. */
  async generateJSON<T = any>(prompt: string): Promise<T> {
    if (!this.client) throw new Error('GEMINI_DISABLED');
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      generationConfig: { responseMimeType: 'application/json', temperature: 0.8 },
    });
    // the model sometimes returns slightly broken JSON: ask once more (but never after a timeout, to stay fast)
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await this.withTimeout(model.generateContent(prompt));
        return this.parseJson<T>(res.response.text());
      } catch (e: any) {
        this.logger.warn(`generateJSON failed (try ${attempt}): ${e?.message || e}`);
        const msg = String(e?.message || '');
        if (attempt >= 2 || msg.includes('TIMEOUT') || msg.includes('429')) throw e;
      }
    }
  }

  /** JSON from a prompt + a file (e.g. a PDF of a test). Documents take longer, so the time limit is wider. */
  async generateJSONWithFile<T = any>(prompt: string, base64: string, mimeType: string, timeoutMs = 90000): Promise<T> {
    return this.generateJSONWithFiles<T>(prompt, [{ base64, mimeType }], timeoutMs);
  }

  /** JSON from a prompt + several files (e.g. a test PDF and the photos of a child's answer sheets). */
  async generateJSONWithFiles<T = any>(prompt: string, files: { base64: string; mimeType: string }[], timeoutMs = 90000): Promise<T> {
    if (!this.client) throw new Error('GEMINI_DISABLED');
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
    });
    try {
      const res = await Promise.race([
        model.generateContent([...files.map((f) => ({ inlineData: { data: f.base64, mimeType: f.mimeType } })), { text: prompt }]),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error('GEMINI_TIMEOUT')), timeoutMs)),
      ]);
      return this.parseJson<T>(res.response.text());
    } catch (e: any) {
      this.logger.warn(`generateJSONWithFile failed: ${e?.message || e}`);
      throw e;
    }
  }

  /** Like generateJSON but with a custom time limit (long outputs such as a whole course). */
  async generateJSONLong<T = any>(prompt: string, timeoutMs = 60000, temperature = 0.7): Promise<T> {
    if (!this.client) throw new Error('GEMINI_DISABLED');
    const model = this.client.getGenerativeModel({ model: this.modelName, generationConfig: { responseMimeType: 'application/json', temperature } });
    // long outputs sometimes come back as broken JSON or hit a busy model: one retry
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await Promise.race([
          model.generateContent(prompt),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error('GEMINI_TIMEOUT')), timeoutMs)),
        ]);
        return this.parseJson<T>(res.response.text());
      } catch (e: any) {
        this.logger.warn(`generateJSONLong failed (try ${attempt}): ${e?.message || e}`);
        if (attempt >= 2 || String(e?.message).includes('TIMEOUT')) throw e;
      }
    }
  }

  async generateText(prompt: string): Promise<string> {
    if (!this.client) throw new Error('GEMINI_DISABLED');
    const model = this.client.getGenerativeModel({ model: this.modelName });
    const res = await this.withTimeout(model.generateContent(prompt));
    return res.response.text();
  }

  private parseJson<T>(text: string): T {
    let t = (text || '').trim();
    if (t.startsWith('```')) {
      t = t.replace(/^```(json)?/i, '').replace(/```$/, '').trim();
    }
    const first = t.indexOf('{');
    const firstArr = t.indexOf('[');
    const start = firstArr !== -1 && (firstArr < first || first === -1) ? firstArr : first;
    if (start > 0) t = t.slice(start);
    try {
      return JSON.parse(t) as T;
    } catch {
      // common model slips: trailing commas, doubled colons
      return JSON.parse(t.replace(/,\s*([}\]])/g, '$1').replace(/"\s*::/g, '":')) as T;
    }
  }
}
