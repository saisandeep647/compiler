import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { GoogleGenAI, Modality } from '@google/genai';
import { SNIPPETS } from './snippets.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '20mb' }));

// Cached module-scope Gemini clients (default v1 for Interactions/Embeddings, v1beta for Live API)
let cachedAi = null;
let cachedAiKey = null;
let cachedLiveAi = null;
let cachedLiveAiKey = null;

function requireApiKey() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured in the server environment.');
    err.status = 500;
    throw err;
  }
  return apiKey;
}

function getGeminiClient() {
  const apiKey = requireApiKey();
  if (!cachedAi || cachedAiKey !== apiKey) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedAiKey = apiKey;
  }
  return cachedAi;
}

function getLiveGeminiClient() {
  const apiKey = requireApiKey();
  if (!cachedLiveAi || cachedLiveAiKey !== apiKey) {
    // Live API (BidiGenerateContent) requires v1beta on @google/genai >= 3.0.0
    cachedLiveAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedLiveAiKey = apiKey;
  }
  return cachedLiveAi;
}

function normalizeImageMime(mime) {
  const m = String(mime || '').trim().toLowerCase();
  if (m === 'image/jpg') return 'image/jpeg';
  if (/^image\/(png|jpeg|webp|gif)$/.test(m)) return m;
  return null;
}

function normalizeAudioMime(mime) {
  const m = String(mime || '').trim().toLowerCase().split(';')[0].trim();
  if (m === 'audio/mp3') return 'audio/mpeg';
  if (m === 'audio/x-wav' || m === 'audio/wave') return 'audio/wav';
  if (m === 'audio/m4a' || m === 'audio/x-m4a') return 'audio/mp4';
  if (/^audio\/(mpeg|wav|ogg|webm|mp4|aac|flac)$/.test(m)) return m;
  return null;
}

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

function averageNormalized(vectors) {
  if (!vectors.length) return [];
  const len = vectors[0].length;
  const out = new Array(len).fill(0);
  for (const vec of vectors) {
    let mag = 0;
    for (let i = 0; i < len; i++) mag += vec[i] * vec[i];
    const norm = Math.sqrt(mag) || 1;
    for (let i = 0; i < len; i++) out[i] += vec[i] / norm;
  }
  let finalMag = 0;
  for (let i = 0; i < len; i++) finalMag += out[i] * out[i];
  const fn = Math.sqrt(finalMag) || 1;
  for (let i = 0; i < len; i++) out[i] /= fn;
  return out;
}

let cachedSnippetEmbeddings = null;

async function ensureSnippetEmbeddings(ai) {
  if (cachedSnippetEmbeddings && cachedSnippetEmbeddings.length === SNIPPETS.length) {
    return cachedSnippetEmbeddings;
  }
  const texts = SNIPPETS.map((s) =>
    `${s.title} | Category: ${s.category} | Language: ${s.language} | Dimension: ${s.dimension} | Tags: ${s.tags.join(', ')} | ${s.description}\n${s.code}`
  );
  const res = await ai.models.embedContent({
    model: 'gemini-embedding-2',
    contents: texts,
  });
  const embeddings = (res.embeddings ?? []).map((e) => e.values ?? []);
  if (embeddings.length !== SNIPPETS.length) {
    throw new Error('Unexpected embedding count returned from gemini-embedding-2.');
  }
  cachedSnippetEmbeddings = embeddings;
  return cachedSnippetEmbeddings;
}

app.get('/api/snippets', (_req, res) => {
  res.json({ snippets: SNIPPETS });
});

// 1. Smart Search & Match (gemini-embedding-2: text, image, and audio cosine similarity)
app.post('/api/snippets/search', async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const imageMimeRaw = typeof req.body?.imageMimeType === 'string' ? req.body.imageMimeType.trim() : 'image/png';
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
    const audioMimeRaw = typeof req.body?.audioMimeType === 'string' ? req.body.audioMimeType.trim() : 'audio/webm';

    if (!query && !imageBase64 && !audioBase64) {
      return res.status(400).json({ error: 'Provide a search query, an image, or an audio clip to match snippets.' });
    }

    const queryContents = [];
    if (query) queryContents.push(query);

    if (imageBase64) {
      const normalizedImageMime = normalizeImageMime(imageMimeRaw);
      if (!normalizedImageMime) {
        return res.status(400).json({ error: 'Unsupported image MIME type. Use PNG, JPEG, WebP, or GIF.' });
      }
      queryContents.push({
        inlineData: {
          data: imageBase64,
          mimeType: normalizedImageMime,
        },
      });
    }

    if (audioBase64) {
      const normalizedAudioMime = normalizeAudioMime(audioMimeRaw);
      if (!normalizedAudioMime) {
        return res.status(400).json({ error: 'Unsupported audio MIME type. Use MP3, WAV, OGG, WebM, M4A, AAC, or FLAC.' });
      }
      queryContents.push({
        inlineData: {
          data: audioBase64,
          mimeType: normalizedAudioMime,
        },
      });
    }

    const ai = getGeminiClient();
    const snippetVectors = await ensureSnippetEmbeddings(ai);

    const qRes = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: queryContents,
    });
    const qVectors = (qRes.embeddings ?? []).map((e) => e.values ?? []).filter((v) => v.length > 0);
    if (!qVectors.length) {
      return res.status(502).json({ error: 'No embedding returned for query.' });
    }
    const queryVector = qVectors.length === 1 ? qVectors[0] : averageNormalized(qVectors);

    const ranked = SNIPPETS.map((snippet, idx) => ({
      ...snippet,
      score: Number(cosineSimilarity(queryVector, snippetVectors[idx]).toFixed(4)),
    })).sort((a, b) => b.score - a.score);

    res.json({
      model: 'gemini-embedding-2',
      query,
      modalities: [
        query ? 'text' : null,
        imageBase64 ? 'image' : null,
        audioBase64 ? 'audio' : null,
      ].filter(Boolean),
      results: ranked,
    });
  } catch (err) {
    const status = err?.status || err?.statusCode || 500;
    const message = err?.message || 'Semantic snippet search failed.';
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
  }
});

// 2. Google Search Grounding (gemini-helium + google_search via Interactions API)
app.post('/api/search-grounding', async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const includeCode = Boolean(req.body?.includeCode);
    const language = typeof req.body?.language === 'string' ? req.body.language.trim().slice(0, 40) : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.slice(0, 6000) : '';
    const rawStyle = typeof req.body?.explainStyle === 'string' ? req.body.explainStyle.trim().toLowerCase() : 'simple';
    const explainStyle = ['simple', 'step-by-step', 'detailed'].includes(rawStyle) ? rawStyle : 'simple';

    if (!query) {
      return res.status(400).json({ error: 'Enter a question or topic to search with Google Search.' });
    }

    const ai = getGeminiClient();

    const styleInstructions = {
      simple:
        'You are a friendly coding teacher inside CodeLens Studio v2.0. Always explain things in very simple, everyday English that even a complete beginner can understand easily. Use short sentences and avoid heavy jargon (if you must use a technical word, explain it in plain words inside parentheses). Structure your reply with:\n- **Quick Answer:** 1–2 simple sentences\n- **Easy Explanation:** a short real-life analogy or plain-English bullets\n- **Simple Example:** a tiny example only if it helps clarity\nUse Google Search results so facts and syntax are up to date.',
      'step-by-step':
        'You are a clear coding tutor inside CodeLens Studio v2.0. Explain using an easy numbered walkthrough (Step 1, Step 2, Step 3...) showing what happens in order, what each important line or concept does, and the final result. Keep sentences short and beginner-friendly. Use Google Search results to keep facts and syntax up to date.',
      detailed:
        'You are a concise, accurate senior programming assistant inside CodeLens Studio v2.0. Use Google Search results to provide up-to-date facts, syntax, library APIs, version details, edge cases, and best practices. Keep answers clear, structured, and practical.',
    };

    let prompt = query;
    if (includeCode && code.trim()) {
      prompt = `User question: ${query}\n\nActive editor language: ${language || 'unknown'}\nActive editor code:\n\`\`\`${language}\n${code}\n\`\`\``;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: styleInstructions[explainStyle],
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const text = interaction.output_text ?? '';
    const sourcesByUrl = new Map();

    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !sourcesByUrl.has(ann.url)) {
                sourcesByUrl.set(ann.url, {
                  url: ann.url,
                  title: ann.title || ann.url,
                });
              }
            }
          }
        }
      }
    }

    res.json({
      model: 'gemini-helium',
      query,
      explainStyle,
      text,
      sources: Array.from(sourcesByUrl.values()),
    });
  } catch (err) {
    const status = err?.status || err?.statusCode || 500;
    const message = err?.message || 'Google Search grounding request failed.';
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
  }
});

// 3. Live Voice Conversations (gemini-4-live via WebSocket bridge on /ws/live)
const ALLOWED_VOICES = new Set(['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede', 'Leda', 'Orus']);

const wss = new WebSocketServer({ server, path: '/ws/live' });

wss.on('connection', (clientWs) => {
  let session = null;
  let connecting = false;
  let closed = false;

  const safeSend = (payload) => {
    if (clientWs.readyState === 1) {
      clientWs.send(JSON.stringify(payload));
    }
  };

  const closeSession = () => {
    if (session) {
      try {
        session.close();
      } catch (_err) {
        // Ignore close errors
      }
      session = null;
    }
  };

  clientWs.on('message', async (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (_err) {
      safeSend({ type: 'error', error: 'Invalid JSON payload.' });
      return;
    }

    if (msg.type === 'start') {
      if (session || connecting) return;
      connecting = true;
      try {
        const liveAi = getLiveGeminiClient();
        const requestedVoice = typeof msg.voiceName === 'string' ? msg.voiceName.trim() : 'Zephyr';
        const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Zephyr';
        const language = typeof msg.language === 'string' ? msg.language.trim().slice(0, 40) : '';
        const code = msg.includeCode && typeof msg.code === 'string' ? msg.code.slice(0, 5000) : '';

        let systemInstruction =
          'You are a friendly, sharp real-time voice coding tutor inside CodeLens Studio v2.0. Help the user understand algorithms, 1D/2D/3D arrays, memory tracing, debugging, and code behavior. Keep spoken replies natural, concise, and clear.';
        if (code.trim()) {
          systemInstruction += `\n\nThe user currently has this ${language || 'code'} open in the editor:\n${code}`;
        }

        const liveSession = await liveAi.live.connect({
          model: 'gemini-4-live',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName } },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction,
          },
          callbacks: {
            onmessage: (message) => {
              const content = message.serverContent;
              if (content?.inputTranscription?.text) {
                safeSend({ inputTranscript: content.inputTranscription.text });
              }
              if (content?.outputTranscription?.text) {
                safeSend({ outputTranscript: content.outputTranscription.text });
              }
              for (const part of content?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  safeSend({ audio: part.inlineData.data });
                }
              }
              if (content?.interrupted) {
                safeSend({ interrupted: true });
              }
              if (content?.turnComplete) {
                safeSend({ turnComplete: true });
              }
            },
            onerror: (err) => {
              safeSend({ type: 'error', error: err?.message || 'Live API session error.' });
            },
            onclose: () => {
              session = null;
              if (!closed) {
                safeSend({ type: 'closed' });
              }
            },
          },
        });

        if (closed) {
          try {
            liveSession.close();
          } catch (_err) {
            // ignore
          }
          return;
        }

        session = liveSession;
        connecting = false;
        safeSend({ type: 'ready', model: 'gemini-4-live', voiceName });
      } catch (err) {
        connecting = false;
        safeSend({
          type: 'error',
          error: err?.message || 'Could not start Live Voice session.',
        });
      }
      return;
    }

    if (msg.type === 'stop') {
      closeSession();
      safeSend({ type: 'closed' });
      return;
    }

    if (typeof msg.audio === 'string' && msg.audio && session) {
      try {
        session.sendRealtimeInput({
          audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      } catch (err) {
        safeSend({ type: 'error', error: err?.message || 'Failed to stream audio input.' });
      }
      return;
    }

    if (typeof msg.text === 'string' && msg.text.trim() && session) {
      try {
        session.sendRealtimeInput({ text: msg.text.trim() });
      } catch (err) {
        safeSend({ type: 'error', error: err?.message || 'Failed to send text message.' });
      }
    }
  });

  clientWs.on('close', () => {
    closed = true;
    closeSession();
  });

  clientWs.on('error', () => {
    closed = true;
    closeSession();
  });
});

app.use(express.static(path.join(__dirname, 'public')));

app.get(['/', '/index.html'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/compilerv2.o.html', (_req, res) => {
  res.sendFile(path.join(__dirname, 'compilerv2.o.html'));
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

server.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
