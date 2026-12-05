import { GoogleGenAI } from '@google/genai';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const VALID_STUDIO_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);
const MAX_TTS_TEXT_LENGTH = 1800;
const MAX_CACHE_ENTRIES = 120;

const ttsAudioCache = new Map<string, Buffer>();

// speechMetadata and speechConfig require v1beta (@google/genai 3.x defaults to v1).
const ttsAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

function getCacheKey(voiceName: string, lang: string, text: string): string {
  return crypto.createHash('sha256').update(`${voiceName}|${lang}|${text}`).digest('hex');
}

function cacheWavBuffer(key: string, wav: Buffer): void {
  if (ttsAudioCache.has(key)) {
    ttsAudioCache.delete(key);
  }
  ttsAudioCache.set(key, wav);
  if (ttsAudioCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = ttsAudioCache.keys().next().value;
    if (oldestKey) ttsAudioCache.delete(oldestKey);
  }
}

function getNarrationStyle(lang: string): string {
  if (lang === 'zh' || lang === 'zh-CN') {
    return 'Warm, clear, reverent Mandarin scripture narrator with natural pacing and gentle pauses';
  }
  return 'Warm, clear, reverent scripture narrator with calm natural pacing';
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      studioTtsAvailable: Boolean(ttsAi),
    });
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    if (!ttsAi) {
      res.status(503).json({ error: 'Studio TTS is unavailable because GEMINI_API_KEY is not configured.' });
      return;
    }

    const rawBody = (req.body ?? {}) as {
      text?: unknown;
      voiceName?: unknown;
      lang?: unknown;
    };

    const text = typeof rawBody.text === 'string' ? rawBody.text.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }

    const clippedText = text.slice(0, MAX_TTS_TEXT_LENGTH);
    const requestedVoice = typeof rawBody.voiceName === 'string' ? rawBody.voiceName.trim() : 'Kore';
    const voiceName = VALID_STUDIO_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
    const lang = typeof rawBody.lang === 'string' ? rawBody.lang.trim() : 'en';

    const cacheKey = getCacheKey(voiceName, lang, clippedText);
    const cached = ttsAudioCache.get(cacheKey);
    if (cached) {
      // Refresh LRU ordering
      cacheWavBuffer(cacheKey, cached);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached);
      return;
    }

    try {
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: clippedText,
                speechMetadata: {
                  style: getNarrationStyle(lang),
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = parts.find((p) => typeof p.inlineData?.data === 'string');
      const base64Audio = audioPart?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'No audio data returned by speech model.' });
        return;
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      cacheWavBuffer(cacheKey, wavBuffer);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Speech generation failed.';
      const status =
        message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : message.includes('403') || message.includes('400')
          ? 502
          : 500;
      res.status(status).json({ error: message });
    }
  });

  const distDir = path.resolve(import.meta.dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const useViteDev =
    process.env.NODE_ENV === 'development' || !fs.existsSync(distIndex);

  if (useViteDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(distIndex);
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Scripture Voice server listening on http://${HOST}:${PORT}`);
  });
}

void startServer();
