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
    try {
      const res = await this.withTimeout(model.generateContent(prompt));
      const text = res.response.text();
      return this.parseJson<T>(text);
    } catch (e: any) {
      this.logger.warn(`generateJSON failed: ${e?.message || e}`);
      throw e;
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
    return JSON.parse(t) as T;
  }
}
