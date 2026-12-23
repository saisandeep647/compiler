import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { SNIPPETS } from './snippets.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '10mb' }));

function getGeminiClient() {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error('GEMINI_API_KEY is not configured in the server environment.');
    err.status = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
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

app.post('/api/snippets/search', async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const imageMimeType = typeof req.body?.imageMimeType === 'string' ? req.body.imageMimeType.trim() : 'image/png';

    if (!query && !imageBase64) {
      return res.status(400).json({ error: 'Provide a search query or an image to match snippets.' });
    }

    const ai = getGeminiClient();
    const snippetVectors = await ensureSnippetEmbeddings(ai);

    const queryContents = [];
    if (query) queryContents.push(query);
    if (imageBase64) {
      if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(imageMimeType)) {
        return res.status(400).json({ error: 'Unsupported image MIME type.' });
      }
      queryContents.push({
        inlineData: {
          data: imageBase64,
          mimeType: imageMimeType,
        },
      });
    }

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
      results: ranked,
    });
  } catch (err) {
    const status = err?.status || err?.statusCode || 500;
    const message = err?.message || 'Semantic snippet search failed.';
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
  }
});

app.get(['/', '/index.html'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/compilerv2.o.html', (_req, res) => {
  res.sendFile(path.join(__dirname, 'compilerv2.o.html'));
});

app.use((_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
