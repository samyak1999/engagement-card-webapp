import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add it in the Settings > Secrets panel.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/customize-card', async (req, res) => {
    try {
      const { requestText, currentData } = req.body as {
        requestText?: string;
        currentData?: Record<string, unknown>;
      };

      if (!requestText || typeof requestText !== 'string' || !requestText.trim()) {
        res.status(400).json({ error: 'Please enter a customization request.' });
        return;
      }

      if (requestText.length > 1500) {
        res.status(400).json({ error: 'Request is too long (maximum 1500 characters).' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = [
        'Current invitation card configuration (JSON):',
        JSON.stringify(currentData ?? {}, null, 2),
        '',
        'Admin customization request:',
        requestText.trim(),
        '',
        'Apply ONLY the changes requested or clearly implied by the admin request, keeping all unspecified fields intact from the current configuration.',
        'Format rules:',
        '- partnerOne, partnerTwo: clean capitalized first names (or full names if explicitly requested).',
        '- monogram: concise initials like "S & A" matching the updated couple names unless explicitly customized.',
        '- introLine: short formal invitation opener (e.g. "YOU\'RE INVITED TO THE").',
        '- eventTitle: concise ceremony title (e.g. "ENGAGEMENT CEREMONY", "RING CEREMONY", "WEDDING RECEPTION").',
        '- timeText: compact time (e.g. "11.30 AM", "6:30 PM").',
        '- dayNumber: 1-2 digit day of month (e.g. "17", "24").',
        '- dayOfWeek: uppercase weekday name (e.g. "SUNDAY", "SATURDAY").',
        '- monthYear: uppercase month and year (e.g. "NOVEMBER, 2030", "DECEMBER, 2026").',
        '- venueLine1: first line of venue/street address.',
        '- venueLine2: second line of venue/city/region.',
        '- footerNote: optional brief dress code or reception note (keep short).',
        '- themeId: pick one of "amethyst", "emerald", "midnight", "burgundy", "ivory" ONLY if the request asks for a color/theme/mood change; otherwise keep current themeId.',
        '- nameStyle: pick "script" (flowing calligraphy) or "serif" (classic editorial) if typography style is mentioned; otherwise keep current.',
        '- nameAccentColor: valid 6-digit hex color (e.g. "#8a6b1e" gold, "#6b2152" plum, "#1f3a2d" emerald) if text color is mentioned; otherwise keep current.',
        '- cardStyle: pick "royal-silk" (uses the purple silk & rings artwork with live overlays) or "bespoke-cotton" (classic letterpress cotton stationery) if the request asks to switch card style; otherwise keep current.',
        '- summary: 1 concise plain-English sentence describing what was customized.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a precision luxury wedding stationery director. Parse any natural-language admin customization request into clean structured JSON fields for an interactive 3D engagement invitation card.',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              partnerOne: { type: Type.STRING },
              partnerTwo: { type: Type.STRING },
              monogram: { type: Type.STRING },
              introLine: { type: Type.STRING },
              eventTitle: { type: Type.STRING },
              timeText: { type: Type.STRING },
              dayNumber: { type: Type.STRING },
              dayOfWeek: { type: Type.STRING },
              monthYear: { type: Type.STRING },
              venueLine1: { type: Type.STRING },
              venueLine2: { type: Type.STRING },
              footerNote: { type: Type.STRING },
              themeId: {
                type: Type.STRING,
                enum: ['amethyst', 'emerald', 'midnight', 'burgundy', 'ivory'],
              },
              nameStyle: {
                type: Type.STRING,
                enum: ['script', 'serif'],
              },
              nameAccentColor: { type: Type.STRING },
              cardStyle: {
                type: Type.STRING,
                enum: ['royal-silk', 'bespoke-cotton'],
              },
              summary: { type: Type.STRING },
            },
            required: [
              'partnerOne',
              'partnerTwo',
              'monogram',
              'introLine',
              'eventTitle',
              'timeText',
              'dayNumber',
              'dayOfWeek',
              'monthYear',
              'venueLine1',
              'venueLine2',
              'themeId',
              'nameStyle',
              'nameAccentColor',
              'cardStyle',
              'summary',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Received an empty response from the customization service.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      res.json({ updates: parsed, summary: parsed.summary || 'Applied your customization request.' });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to process customization request.';
      const status =
        message.includes('API_KEY') || message.includes('PERMISSION_DENIED') ? 403 : 500;
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Atelier Vow server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
