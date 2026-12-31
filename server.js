import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-3.5-flash-lite';

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getFriendlyError(error) {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key is missing or invalid. Please check environment variables.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  if (lower.includes('not configured')) {
    return {
      status: 503,
      message: 'Gemini API key is not configured. Please set GEMINI_API_KEY in environment variables.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unexpected error communicating with Gemini API.',
  };
}

function safeParseJson(raw, fallbackLabel) {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    throw new Error(`Empty response received for ${fallbackLabel}.`);
  }
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(cleaned);
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// 1. Venue Conflict Detector — AI Suggest Alternate Slot
app.post('/api/ai/suggest-slot', async (req, res) => {
  try {
    const { conflict, allEvents, venues } = req.body ?? {};
    if (!conflict?.eventA || !conflict?.eventB) {
      res.status(400).json({ error: 'Conflict details with eventA and eventB are required.' });
      return;
    }

    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are Eventora AI, a fast campus operations coordinator for Indian colleges. Suggest the best conflict-free venue/time slot (prefer moving Pending Approval or smaller events). Avoid all overlapping existingEvents. Keep reasons under 18 words.',
      input: JSON.stringify({
        task: 'Suggest an optimal conflict-free alternate venue and/or time slot.',
        conflict,
        availableVenues: venues ?? [
          'Main Auditorium',
          'Auditorium Annex',
          'Exhibition Hall',
          'University Sports Ground',
          'CS Lab 1',
          'CS Lab 2',
          'Seminar Hall A',
          'Seminar Hall B',
          'Mini Auditorium',
          'Open Ground',
          'Main Quadrangle',
          'Innovation Hub',
        ],
        existingEvents: allEvents ?? [],
        rules: [
          'Times must be in 24-hour HH:MM format (e.g. 14:00, 16:00).',
          'Date must be in YYYY-MM-DD format.',
          'Keep event duration equal to or very close to the original duration.',
          'Choose a venue capacity appropriate for the expectedStudents count.',
          'Return one clear primary recommendation and two short alternative options.',
        ],
      }),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            eventIdToMove: { type: 'string' },
            eventNameToMove: { type: 'string' },
            recommendedVenue: { type: 'string' },
            recommendedDate: { type: 'string' },
            recommendedStartTime: { type: 'string' },
            recommendedEndTime: { type: 'string' },
            reason: { type: 'string' },
            alternatives: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  venue: { type: 'string' },
                  date: { type: 'string' },
                  startTime: { type: 'string' },
                  endTime: { type: 'string' },
                  note: { type: 'string' },
                },
                required: ['venue', 'date', 'startTime', 'endTime', 'note'],
              },
            },
          },
          required: [
            'eventIdToMove',
            'eventNameToMove',
            'recommendedVenue',
            'recommendedDate',
            'recommendedStartTime',
            'recommendedEndTime',
            'reason',
            'alternatives',
          ],
        },
      },
    });

    const data = safeParseJson(interaction.output_text, 'alternate slot suggestion');
    res.json(data);
  } catch (error) {
    const { status, message } = getFriendlyError(error);
    res.status(status).json({ error: message });
  }
});

// 2. AI Fest Planner — Structured JSON plan
app.post('/api/ai/plan-fest', async (req, res) => {
  try {
    const {
      eventName,
      eventType,
      club,
      expectedStudents,
      budgetInr,
      duration,
      venue,
      specialNotes,
    } = req.body ?? {};

    if (!eventName || !eventType || !budgetInr) {
      res.status(400).json({ error: 'Event name, type, and budget in INR are required.' });
      return;
    }

    const numericBudget = Math.max(1000, Number(budgetInr) || 50000);
    const numericStudents = Math.max(10, Number(expectedStudents) || 100);

    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are Eventora AI for Indian colleges. Output a crisp, fast JSON event blueprint calibrated to INR (₹). Budget amounts MUST sum EXACTLY to budgetInr using these 5 categories: "AV/Venue", "Food & Refreshments", "Prizes & Certificates", "Promotion", "Buffer". Include 4 committees: "Tech", "PR", "Registration", "Hospitality". Keep every note short (under 12 words).',
      input: JSON.stringify({
        eventName,
        eventType,
        organizingClub: club || 'Student Council',
        expectedStudents: numericStudents,
        budgetInr: numericBudget,
        duration: duration || '1 Day (6 Hours)',
        venue: venue || 'Main Auditorium',
        specialNotes: specialNotes || '',
        requirements: [
          '6 to 7 concise timeline items from registration to wrap-up.',
          `Budget integers must sum EXACTLY to ${numericBudget}.`,
          '4 committees with headcount and 2 short bullet tasks each.',
          '6 concise pre-event checklist items with deadlines like T-7 days, T-1 day.',
        ],
      }),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            eventTitle: { type: 'string' },
            summary: { type: 'string' },
            totalBudgetInr: { type: 'number' },
            timeline: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  time: { type: 'string' },
                  activity: { type: 'string' },
                  owner: { type: 'string' },
                  notes: { type: 'string' },
                },
                required: ['time', 'activity', 'owner', 'notes'],
              },
            },
            budget: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category: { type: 'string' },
                  amountInr: { type: 'number' },
                  percentage: { type: 'number' },
                  notes: { type: 'string' },
                },
                required: ['category', 'amountInr', 'percentage', 'notes'],
              },
            },
            committees: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  leadRole: { type: 'string' },
                  headcount: { type: 'number' },
                  responsibilities: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                },
                required: ['name', 'leadRole', 'headcount', 'responsibilities'],
              },
            },
            checklist: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  task: { type: 'string' },
                  category: { type: 'string' },
                  deadlineOffset: { type: 'string' },
                },
                required: ['task', 'category', 'deadlineOffset'],
              },
            },
          },
          required: ['eventTitle', 'summary', 'totalBudgetInr', 'timeline', 'budget', 'committees', 'checklist'],
        },
      },
    });

    const data = safeParseJson(interaction.output_text, 'fest plan');
    res.json(data);
  } catch (error) {
    const { status, message } = getFriendlyError(error);
    res.status(status).json({ error: message });
  }
});

// 3. Notice & Content Studio
app.post('/api/ai/generate-content', async (req, res) => {
  try {
    const { format, eventDetails, languageTone, extraInstructions } = req.body ?? {};
    if (!format || !eventDetails?.name) {
      res.status(400).json({ error: 'Format and event name are required.' });
      return;
    }

    const formatGuides = {
      permission_letter:
        'Write a formal Indian university/college permission letter addressed to the HOD / Principal requesting venue booking, permission to conduct the event, student attendance/duty leave considerations if applicable, and budget/AV support. Include Date, To, Subject, formal body, Event Snapshot details, and clean Sign-off placeholders.',
      whatsapp_announcement:
        'Write a crisp, high-energy college WhatsApp group announcement with smart, restrained emojis, clear bolded markers using single asterisks (*text*) for WhatsApp formatting, Date/Time/Venue/Fee details, why students should join, and a clear Registration link/contact placeholder.',
      instagram_caption:
        'Write a punchy, memorable Instagram caption suited for an Indian college fest page, featuring a strong hook line, crisp event highlights, call-to-action ("Link in bio"), and 10–12 relevant college/tech/cultural hashtags.',
      anchor_script:
        'Write an engaging Stage Anchor / Hosting Script featuring an Opening Welcome (with light Indian college energy), Chief Guest/Faculty Introduction cue, Event Rules / Transition cue, Crowd Engagement prompt, and Closing Vote of Thanks cue. Use clean [Cue: ...] brackets.',
    };

    const guide = formatGuides[format] ?? formatGuides.whatsapp_announcement;

    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction: `You are Eventora AI, a concise campus communications writer for Indian colleges. Return only the ready-to-copy draft with no markdown fences or preamble. Keep it crisp and impactful. Tone: ${languageTone || 'Crisp English'}.`,
      input: `FORMAT:\n${guide}\n\nEVENT:\n${JSON.stringify(eventDetails)}\n\nEXTRA:\n${extraInstructions || 'None'}`,
    });

    const content = (interaction.output_text ?? '').trim();
    if (!content) {
      throw new Error('No content generated by Gemini API.');
    }
    res.json({ content });
  } catch (error) {
    const { status, message } = getFriendlyError(error);
    res.status(status).json({ error: message });
  }
});

// 4. Crisis / Plan-B Mode
app.post('/api/ai/crisis-plan', async (req, res) => {
  try {
    const { scenario, eventContext, customDetails } = req.body ?? {};
    if (!scenario) {
      res.status(400).json({ error: 'Emergency scenario is required.' });
      return;
    }

    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'You are Eventora AI Crisis Command for Indian colleges. Return EXACTLY 3 crisp, calm coordinator steps ("0–5 mins", "5–15 mins", "15+ mins") with committee owners, plus a short Stage Mic Announcement and WhatsApp update. Keep text concise.',
      input: JSON.stringify({
        crisisScenario: scenario,
        customDetails: customDetails || '',
        affectedEvent: eventContext || {
          name: 'Active Campus Event',
          venue: 'Main Auditorium / Open Ground',
          expectedStudents: 250,
        },
      }),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            situationSummary: { type: 'string' },
            severity: { type: 'string' },
            steps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  stepNumber: { type: 'number' },
                  timeframe: { type: 'string' },
                  owner: { type: 'string' },
                  action: { type: 'string' },
                },
                required: ['stepNumber', 'timeframe', 'owner', 'action'],
              },
            },
            stageAnnouncement: { type: 'string' },
            whatsappAnnouncement: { type: 'string' },
          },
          required: ['situationSummary', 'severity', 'steps', 'stageAnnouncement', 'whatsappAnnouncement'],
        },
      },
    });

    const data = safeParseJson(interaction.output_text, 'crisis plan');
    res.json(data);
  } catch (error) {
    const { status, message } = getFriendlyError(error);
    res.status(status).json({ error: message });
  }
});

// 5. Student Helpdesk Bot
app.post('/api/ai/helpdesk', async (req, res) => {
  try {
    const { message, history, events, conflicts } = req.body ?? {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'A question message is required.' });
      return;
    }

    const ai = getAiClient();

    const transcriptLines = Array.isArray(history)
      ? history
          .slice(-8)
          .filter(
            (h) =>
              Boolean(h) &&
              typeof h === 'object' &&
              typeof h.text === 'string' &&
              typeof h.role === 'string'
          )
          .map((h) => `${h.role === 'user' ? 'Student' : 'Helpdesk'}: ${h.text}`)
      : [];

    const systemInstruction = `You are Eventora AI Helpdesk Bot for a college campus. Answer strictly from the LIVE DATA below in 2–4 short, clear sentences (or compact bullets). ALWAYS reply strictly in clear, natural English — even if the student types in Hindi, Hinglish, or another language, understand their question and reply exclusively in English. Never use Hinglish or Devanagari Hindi script. Currency: INR (₹). Never invent missing details.

EVENTS:
${JSON.stringify(events ?? [])}

CONFLICTS:
${JSON.stringify(conflicts ?? [])}`;

    const promptInput =
      transcriptLines.length > 0
        ? `Previous conversation:\n${transcriptLines.join('\n')}\n\nStudent: ${message}`
        : message;

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction: systemInstruction,
      input: promptInput,
    });

    const reply = (interaction.output_text ?? '').trim();
    if (!reply) {
      throw new Error('No reply returned by helpdesk model.');
    }
    res.json({ reply });
  } catch (error) {
    const { status, message } = getFriendlyError(error);
    res.status(status).json({ error: message });
  }
});

// Return JSON 404 for unknown API routes
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// Serve built Vite static files from dist
const distPath = path.resolve(__dirname, 'dist');
const indexPath = path.join(distPath, 'index.html');
app.use(express.static(distPath));

// Catch-all fallback route for client-side React routing
app.get('*', (_req, res) => {
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res
      .status(500)
      .send('Build output not found. Please run "npm run build" before starting the server.');
  }
});

const port = Number(process.env.PORT) || 5000;
app.listen(port, '0.0.0.0', () => {
  console.log(`Eventora AI production server listening on port ${port}`);
});
