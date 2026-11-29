import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {GoogleGenAI, ThinkingLevel} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface RouteSummaryPayload {
  id: string;
  label: string;
  isFastest: boolean;
  distanceKm: number;
  durationMin: number;
  staticDurationMin?: number | null;
  trafficLevel: string;
  viaSummary?: string;
  timeSavedMin?: number;
}

interface AiAnalysisRequestBody {
  originName: string;
  destinationName: string;
  travelMode: string;
  dataSource: 'live' | 'estimated' | 'demo';
  routes: RouteSummaryPayload[];
  question?: string;
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(express.json({limit: '64kb'}));

  // Public runtime config for browser Google Maps SDK initialization
  app.get('/api/maps-config', (_req, res) => {
    const mapsKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      '';
    const hasGemini = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({
      mapsApiKey: mapsKey,
      hasGemini,
    });
  });

  // Server-side Gemini AI route analysis grounded strictly in routing metrics
  app.post('/api/ai-route-analysis', async (req, res) => {
    const body = req.body as Partial<AiAnalysisRequestBody> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({error: 'Invalid request body.'});
      return;
    }

    const originName = sanitizeText(body.originName, 140);
    const destinationName = sanitizeText(body.destinationName, 140);
    const travelMode = sanitizeText(body.travelMode, 40);
    const dataSource =
      body.dataSource === 'live' ||
      body.dataSource === 'estimated' ||
      body.dataSource === 'demo'
        ? body.dataSource
        : 'demo';
    const question = sanitizeText(body.question, 240);

    if (!originName || !destinationName || !travelMode) {
      res
        .status(400)
        .json({error: 'Origin, destination, and travel mode are required.'});
      return;
    }

    if (!Array.isArray(body.routes) || body.routes.length === 0 || body.routes.length > 5) {
      res.status(400).json({error: 'Between 1 and 5 routes are required.'});
      return;
    }

    const cleanRoutes: RouteSummaryPayload[] = body.routes.map((r, idx) => ({
      id: sanitizeText(r?.id, 32) || `route-${idx + 1}`,
      label: sanitizeText(r?.label, 80) || `Route ${idx + 1}`,
      isFastest: Boolean(r?.isFastest),
      distanceKm:
        typeof r?.distanceKm === 'number' && Number.isFinite(r.distanceKm)
          ? Number(r.distanceKm.toFixed(2))
          : 0,
      durationMin:
        typeof r?.durationMin === 'number' && Number.isFinite(r.durationMin)
          ? Math.max(1, Math.round(r.durationMin))
          : 1,
      staticDurationMin:
        typeof r?.staticDurationMin === 'number' &&
        Number.isFinite(r.staticDurationMin)
          ? Math.max(1, Math.round(r.staticDurationMin))
          : null,
      trafficLevel: sanitizeText(r?.trafficLevel, 40) || 'Unknown',
      viaSummary: sanitizeText(r?.viaSummary, 140),
      timeSavedMin:
        typeof r?.timeSavedMin === 'number' && Number.isFinite(r.timeSavedMin)
          ? Math.max(0, Math.round(r.timeSavedMin))
          : 0,
    }));

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini AI service is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    const systemInstruction = [
      'You are the AI Route Assistant for Mysuru Smart Traffic Route Finder.',
      'Your job is to explain route comparison results in clear, helpful, everyday language for commuters in Mysuru, Karnataka.',
      'STRICT GROUNDING RULES:',
      '1. Reference ONLY the exact numbers, route labels, distances (km), travel times (minutes), traffic levels, and time-saved figures provided in the structured JSON payload.',
      '2. NEVER invent road closures, accidents, construction, weather, police checks, or travel times not present in the input.',
      '3. If dataSource is "demo", explicitly mention that this comparison is from the academic Dijkstra demo simulation.',
      '4. If dataSource is "estimated", clarify that the duration is schedule or path-estimated without live road traffic telemetry.',
      '5. Keep the response concise: 2 to 4 crisp sentences.',
    ].join(' ');

    const userPrompt = JSON.stringify(
      {
        originName,
        destinationName,
        travelMode,
        dataSource,
        routes: cleanRoutes,
        userQuestion:
          question ||
          'Explain why the recommended route is fastest compared to the alternatives.',
      },
      null,
      2
    );

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze these Mysuru routing results and answer the user question:\n\n${userPrompt}`,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const explanation = (response.text ?? '').trim();
      if (!explanation) {
        res.status(502).json({error: 'Empty response received from Gemini AI.'});
        return;
      }

      res.json({explanation});
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate AI analysis.';
      console.error('Gemini AI route analysis error:', message);
      res.status(502).json({
        error:
          'Unable to generate AI route explanation right now. Please try again.',
      });
    }
  });

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Mysuru Smart Traffic Route Finder listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
