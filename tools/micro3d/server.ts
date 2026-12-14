import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {isMainThread} from 'node:worker_threads';
import {fileURLToPath} from 'url';
import JSZip from 'jszip';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({limit: '10mb'}));

interface PolyHavenAssetEntry {
  name?: string;
  categories?: string[];
  tags?: string[];
  download_count?: number;
}

let polyHavenCache: {
  fetchedAt: number;
  assets: Record<string, PolyHavenAssetEntry>;
} | null = null;

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 15000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'User-Agent': 'MICRO3D-STUDIO/1.0',
        ...(init.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ok: true});
});

app.get('/api/native/runtime', (_req, res) => {
  const cpus = os.cpus();
  res.json({
    cpuCount: cpus.length,
    cpuModel: cpus[0]?.model ?? `${os.arch()} CPU`,
    arch: os.arch(),
    platform: os.platform(),
    totalRamMB: Math.round(os.totalmem() / (1024 * 1024)),
    freeRamMB: Math.round(os.freemem() / (1024 * 1024)),
    nodeWorkerThreadsSupported: typeof isMainThread === 'boolean',
    plugins: {
      polyHavenTextures: true,
      trellis1: true,
      trellis2: true,
    },
  });
});

function validateSafeGpuEndpointUrl(rawUrl: string, fallback: string): URL {
  const candidate =
    typeof rawUrl === 'string' && rawUrl.trim().length > 0
      ? rawUrl.trim().replace(/\/+$/, '')
      : fallback;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('URL de servidor GPU o Hugging Face Space inválida.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('No se permiten credenciales incrustadas en la URL del servidor GPU.');
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1') {
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Protocolo inválido para servidor GPU local.');
    }
    const portNum = parsed.port ? Number(parsed.port) : parsed.protocol === 'https:' ? 443 : 80;
    if (!Number.isInteger(portNum) || portNum < 1024 || portNum > 65535 || portNum === PORT) {
      throw new Error(
        `El puente GPU local debe usar un puerto explícito entre 1024 y 65535 (distinto de ${PORT}, por ejemplo :7860).`,
      );
    }
    return parsed;
  }

  const isIpLiteral = host.includes(':') || /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
  const allowedRemoteHost =
    host.endsWith('.hf.space') ||
    host.endsWith('.gradio.live') ||
    host.endsWith('.trycloudflare.com');

  if (parsed.protocol !== 'https:' || isIpLiteral || !allowedRemoteHost) {
    throw new Error(
      'Por seguridad solo se permiten endpoints HTTPS públicos (*.hf.space, *.gradio.live, *.trycloudflare.com) o puente GPU local (http://127.0.0.1:7860).',
    );
  }
  return parsed;
}

function validateSafeRemoteAssetUrl(rawAssetUrl: string, baseOrigin: string): string {
  const normalized = rawAssetUrl.startsWith('http')
    ? rawAssetUrl
    : `${baseOrigin}${rawAssetUrl.startsWith('/') ? '' : '/'}${rawAssetUrl}`;
  const parsed = new URL(normalized);
  const host = parsed.hostname.toLowerCase();
  const sameValidatedOrigin = parsed.origin === baseOrigin;
  const trustedHttpsRemote =
    parsed.protocol === 'https:' &&
    (host.endsWith('.hf.space') ||
      host.endsWith('.gradio.live') ||
      host.endsWith('.trycloudflare.com') ||
      host.endsWith('.huggingface.co'));

  if (!sameValidatedOrigin && !trustedHttpsRemote) {
    throw new Error('URL de archivo remoto fuera del dominio permitido.');
  }
  return parsed.toString();
}

function extractFileFromPayloadArray(payload: unknown, baseOrigin: string): string | null {
  if (!Array.isArray(payload)) return null;
  for (const entry of payload) {
    if (typeof entry === 'string') {
      if (entry.startsWith('data:image/')) return entry;
      if (entry.startsWith('/file=') || entry.startsWith('/gradio_api/file=') || entry.startsWith('http')) {
        return validateSafeRemoteAssetUrl(entry, baseOrigin);
      }
    }
    if (entry && typeof entry === 'object') {
      const obj = entry as {url?: string; path?: string};
      if (obj.url) return validateSafeRemoteAssetUrl(obj.url, baseOrigin);
      if (obj.path) return validateSafeRemoteAssetUrl(`/gradio_api/file=${obj.path}`, baseOrigin);
    }
  }
  return null;
}

function parseGradioSseFirstFile(sseText: string, baseOrigin: string): string | null {
  const lines = sseText.split('\n');
  let sawError = false;
  let errorDetail = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === 'event: error') {
      sawError = true;
      continue;
    }
    if (sawError && line.startsWith('data:')) {
      errorDetail = line.slice(5).trim();
      sawError = false;
    }
  }

  const dataLines = lines
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trim());

  for (let i = dataLines.length - 1; i >= 0; i--) {
    try {
      const payload = JSON.parse(dataLines[i]) as unknown;
      const extracted = extractFileFromPayloadArray(payload, baseOrigin);
      if (extracted) return extracted;
    } catch {
      // Ignorar línea no JSON
    }
  }

  if (errorDetail) {
    throw new Error(`El servidor remoto devolvió un error: ${errorDetail}`);
  }
  return null;
}

async function uploadToGradioEndpoint(
  base: string,
  dataUrl: string,
  fileStem: string,
): Promise<Record<string, unknown>> {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    return {url: dataUrl, meta: {_type: 'gradio.FileData'}};
  }
  const mimeType = match[1];
  const ext = mimeType.includes('jpeg') || mimeType.includes('jpg') ? 'jpg' : 'png';
  const imgBytes = Buffer.from(match[2], 'base64');

  for (const uploadPath of [`${base}/gradio_api/upload`, `${base}/upload`]) {
    try {
      const form = new FormData();
      form.append('files', new Blob([imgBytes], {type: mimeType}), `${fileStem}.${ext}`);
      const upRes = await fetchWithTimeout(uploadPath, {method: 'POST', body: form}, 20000);
      if (upRes.ok) {
        const upJson = (await upRes.json()) as unknown;
        if (Array.isArray(upJson) && typeof upJson[0] === 'string') {
          return {
            path: upJson[0],
            orig_name: `${fileStem}.${ext}`,
            mime_type: mimeType,
            meta: {_type: 'gradio.FileData'},
          };
        }
      }
    } catch {
      // Intentar ruta alternativa o continuar inline
    }
  }

  return {
    url: dataUrl,
    meta: {_type: 'gradio.FileData'},
  };
}

async function callGradioEndpoint(
  base: string,
  fnNames: string[],
  dataPayload: unknown[],
  sseTimeoutMs = 120000,
  includeLegacyPredict = false,
): Promise<{fileUrl: string | null; lastStatus: number}> {
  const callUrls: Array<{url: string; body: Record<string, unknown>; isDirectPredict: boolean}> = [];
  for (const rawFn of fnNames) {
    const fn = rawFn.replace(/^\//, '');
    callUrls.push({
      url: `${base}/gradio_api/call/${fn}`,
      body: {data: dataPayload},
      isDirectPredict: false,
    });
    callUrls.push({
      url: `${base}/call/${fn}`,
      body: {data: dataPayload},
      isDirectPredict: false,
    });
    callUrls.push({
      url: `${base}/run/${fn}`,
      body: {data: dataPayload},
      isDirectPredict: true,
    });
  }
  if (includeLegacyPredict) {
    callUrls.push({
      url: `${base}/api/predict`,
      body: {data: dataPayload},
      isDirectPredict: true,
    });
  }

  let lastStatus = 0;
  for (const candidate of callUrls) {
    let postRes: Response;
    try {
      postRes = await fetchWithTimeout(
        candidate.url,
        {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(candidate.body),
        },
        20000,
      );
    } catch {
      continue;
    }

    lastStatus = postRes.status;
    if (postRes.status === 404 || postRes.status === 405) {
      continue;
    }
    if (!postRes.ok) {
      continue;
    }

    const json = (await postRes.json()) as {event_id?: string; data?: unknown};
    if (json.event_id) {
      const sseRes = await fetchWithTimeout(
        `${candidate.url}/${json.event_id}`,
        {},
        sseTimeoutMs,
      );
      lastStatus = sseRes.status;
      if (!sseRes.ok) {
        throw new Error(`Error leyendo cola remota (${sseRes.status}).`);
      }
      const sseBody = await sseRes.text();
      return {
        fileUrl: parseGradioSseFirstFile(sseBody, base),
        lastStatus: sseRes.status,
      };
    }

    if (candidate.isDirectPredict || Array.isArray(json.data)) {
      return {
        fileUrl: extractFileFromPayloadArray(json.data, base),
        lastStatus: postRes.status,
      };
    }
  }

  return {fileUrl: null, lastStatus};
}

// Plugin Gratuito CC0: Catálogo real de texturas Poly Haven (sin clave API)
app.get('/api/plugins/polyhaven/textures', async (req, res) => {
  try {
    const q = String(req.query.q ?? '').trim().toLowerCase();
    const now = Date.now();

    if (!polyHavenCache || now - polyHavenCache.fetchedAt > 15 * 60 * 1000) {
      const response = await fetchWithTimeout(
        'https://api.polyhaven.com/assets?t=textures',
        {},
        15000,
      );
      if (!response.ok) {
        throw new Error(`Poly Haven respondió con estado ${response.status}.`);
      }
      const data = (await response.json()) as Record<string, PolyHavenAssetEntry>;
      polyHavenCache = {fetchedAt: now, assets: data};
    }

    const items = Object.entries(polyHavenCache.assets)
      .map(([id, meta]) => ({
        id,
        name: meta.name || id,
        categories: Array.isArray(meta.categories) ? meta.categories : [],
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        downloads: Number(meta.download_count ?? 0),
        thumbnailUrl: `https://cdn.polyhaven.com/asset_img/thumbs/${id}.png?width=256`,
      }))
      .filter((item) => {
        if (!q) return true;
        return (
          item.id.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.categories.some((c) => c.toLowerCase().includes(q)) ||
          item.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.downloads - a.downloads)
      .slice(0, 24);

    res.json({
      items,
      attribution: 'Powered by Poly Haven (CC0)',
    });
  } catch (err: unknown) {
    res.status(502).json({
      error:
        err instanceof Error
          ? `No se pudo consultar Poly Haven: ${err.message}`
          : 'Error consultando Poly Haven.',
    });
  }
});

// Descarga directa de mapa Diffuse de Poly Haven convertido a Data URL seguro para GLB y Three.js
app.get('/api/plugins/polyhaven/texture-data', async (req, res) => {
  try {
    const id = String(req.query.id ?? '').trim();
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
      res.status(400).json({error: 'Identificador de textura Poly Haven inválido.'});
      return;
    }

    const filesRes = await fetchWithTimeout(
      `https://api.polyhaven.com/files/${encodeURIComponent(id)}`,
      {},
      15000,
    );
    if (!filesRes.ok) {
      throw new Error(`No se encontraron archivos para "${id}" (${filesRes.status}).`);
    }

    const filesJson = (await filesRes.json()) as Record<
      string,
      Record<string, Record<string, {url?: string}>>
    >;

    const mapPriority = ['Diffuse', 'col', 'Albedo', 'BaseColor'];
    const preferredRes = ['1k', '512', '2k'];
    const preferredFmt = ['jpg', 'png'];

    let chosenUrl: string | null = null;
    let chosenMap = 'Diffuse';

    for (const mapKey of mapPriority) {
      const mapObj = filesJson[mapKey];
      if (!mapObj) continue;
      for (const rKey of preferredRes) {
        const resObj = mapObj[rKey];
        if (!resObj) continue;
        for (const fmt of preferredFmt) {
          if (resObj[fmt]?.url) {
            chosenUrl = resObj[fmt].url!;
            chosenMap = `${mapKey} (${rKey} ${fmt.toUpperCase()})`;
            break;
          }
        }
        if (chosenUrl) break;
      }
      if (chosenUrl) break;
    }

    // Fallback al primer mapa disponible si difuso tiene otro nombre
    if (!chosenUrl) {
      for (const [mKey, mapObj] of Object.entries(filesJson)) {
        if (!mapObj || typeof mapObj !== 'object') continue;
        const rObj = mapObj['1k'] || mapObj['512'] || Object.values(mapObj)[0];
        if (rObj && typeof rObj === 'object') {
          const fmtObj = (rObj as Record<string, {url?: string}>).jpg || (rObj as Record<string, {url?: string}>).png;
          if (fmtObj?.url) {
            chosenUrl = fmtObj.url;
            chosenMap = mKey;
            break;
          }
        }
      }
    }

    if (!chosenUrl) {
      throw new Error(`El activo "${id}" no expone textura difusa JPG/PNG compatible.`);
    }

    const imgRes = await fetchWithTimeout(chosenUrl, {}, 20000);
    if (!imgRes.ok) {
      throw new Error(`Fallo descargando mapa ${chosenMap} (${imgRes.status}).`);
    }

    const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
    const mimeType = contentType.includes('png') ? 'image/png' : 'image/jpeg';
    const arrBuf = await imgRes.arrayBuffer();
    const base64 = Buffer.from(arrBuf).toString('base64');

    res.json({
      id,
      mapName: chosenMap,
      mimeType,
      dataUrl: `data:${mimeType};base64,${base64}`,
      attribution: 'Powered by Poly Haven (CC0)',
    });
  } catch (err: unknown) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Error descargando textura Poly Haven.',
    });
  }
});

// Plugin Opt-In Gratuito: Estimación de Profundidad por Hugging Face / Colab / GPU Local (Gradio)
app.post('/api/plugins/hf/trellis2', async (req, res) => {
  try {
    const {
      imageDataUrl,
      userAuthorized,
      spaceUrl,
      resolution,
      seed,
      textureSize,
    } = req.body ?? {};

    if (userAuthorized !== true) {
      res.status(403).json({
        error: 'Se requiere autorización explícita del usuario antes de enviar la imagen a TRELLIS.2.',
      });
      return;
    }

    if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      res.status(400).json({error: 'Imagen inválida. Debe enviarse en formato Data URL.'});
      return;
    }

    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      res.status(400).json({error: 'Formato base64 de imagen inválido.'});
      return;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = validateSafeGpuEndpointUrl(
        typeof spaceUrl === 'string' ? spaceUrl : '',
        'https://microsoft-trellis-2.hf.space',
      );
    } catch (urlErr: unknown) {
      res.status(400).json({
        error: urlErr instanceof Error ? urlErr.message : 'URL de endpoint TRELLIS.2 inválida.',
      });
      return;
    }
    const base = parsedUrl.origin;

    const imageInput = await uploadToGradioEndpoint(base, imageDataUrl, 'reference');

    let promptImageInput = imageInput;
    try {
      const preResult = await callGradioEndpoint(
        base,
        ['preprocess_image'],
        [imageInput],
        30000,
        false,
      );
      if (preResult.fileUrl) {
        promptImageInput = {
          url: preResult.fileUrl,
          meta: {_type: 'gradio.FileData'},
        };
      }
    } catch {
      // Si el Space omite preprocess_image, usar imagen original
    }

    const safeSeed = Math.max(0, Math.min(2147483647, Math.floor(Number(seed) || 0)));
    const safeRes = resolution === '1024' ? '1024' : '512';
    const safeTex = Number(textureSize) === 2048 ? 2048 : 1024;

    const {fileUrl: glbRawUrl, lastStatus} = await callGradioEndpoint(
      base,
      ['generate_glb', 'generate_and_extract_glb'],
      [
        promptImageInput,
        safeSeed,
        safeRes,
        7.5,
        0.7,
        12,
        5,
        7.5,
        0.5,
        12,
        3,
        1.0,
        0.0,
        12,
        3,
        100000,
        safeTex,
      ],
      120000,
      true,
    );

    if (!glbRawUrl) {
      throw new Error(
        `El endpoint ${parsedUrl.hostname} agotó su cuota, está en cola o rechazó la petición (HTTP ${lastStatus || 503}). Puedes usar el estilo local "TRELLIS SLAT / O-Voxel (Offline)".`,
      );
    }

    const safeGlbUrl = validateSafeRemoteAssetUrl(glbRawUrl, base);
    const glbFetch = await fetchWithTimeout(safeGlbUrl, {}, 45000);
    if (!glbFetch.ok) {
      throw new Error(`No se pudo descargar el GLB generado (${glbFetch.status}).`);
    }

    const arrBuf = await glbFetch.arrayBuffer();
    if (arrBuf.byteLength > 45 * 1024 * 1024) {
      throw new Error('El GLB remoto supera el límite seguro de 45 MB.');
    }

    const glbBuf = Buffer.from(arrBuf);
    if (glbBuf.byteLength < 12 || glbBuf.readUInt32LE(0) !== 0x46546c67) {
      throw new Error('El archivo devuelto por el servidor TRELLIS.2 no es un GLB binario válido.');
    }

    res.json({
      glbBase64: glbBuf.toString('base64'),
      byteLength: glbBuf.byteLength,
      fileName: 'trellis2_modelo.glb',
      sourceSpace: parsedUrl.hostname,
      license: 'MIT (microsoft/TRELLIS.2)',
    });
  } catch (err: unknown) {
    res.status(502).json({
      error:
        err instanceof Error
          ? err.message
          : 'Error consultando plugin TRELLIS.2.',
    });
  }
});

// Plugin Opt-In Código Abierto (MIT): Microsoft TRELLIS.1-Large (SLAT) vía HF Space, Colab o GPU local
app.post('/api/plugins/hf/trellis1', async (req, res) => {
  try {
    const {
      imageDataUrl,
      extraImageDataUrls,
      userAuthorized,
      spaceUrl,
      seed,
      meshSimplify,
      textureSize,
    } = req.body ?? {};

    if (userAuthorized !== true) {
      res.status(403).json({
        error: 'Se requiere autorización explícita del usuario antes de enviar la imagen a TRELLIS.1.',
      });
      return;
    }

    if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      res.status(400).json({error: 'Imagen inválida. Debe enviarse en formato Data URL.'});
      return;
    }

    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      res.status(400).json({error: 'Formato base64 de imagen inválido.'});
      return;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = validateSafeGpuEndpointUrl(
        typeof spaceUrl === 'string' ? spaceUrl : '',
        'https://trellis-community-trellis.hf.space',
      );
    } catch (urlErr: unknown) {
      res.status(400).json({
        error: urlErr instanceof Error ? urlErr.message : 'URL de endpoint TRELLIS.1 inválida.',
      });
      return;
    }
    const base = parsedUrl.origin;

    const imageInput = await uploadToGradioEndpoint(base, imageDataUrl, 'reference_front');
    const multiImageInputs: Array<Record<string, unknown>> = [];
    if (Array.isArray(extraImageDataUrls)) {
      const validExtras = extraImageDataUrls
        .filter((u): u is string => typeof u === 'string' && u.startsWith('data:image/'))
        .slice(0, 3);
      for (let i = 0; i < validExtras.length; i++) {
        multiImageInputs.push(await uploadToGradioEndpoint(base, validExtras[i], `reference_view_${i + 2}`));
      }
    }

    let promptImageInput = imageInput;
    if (multiImageInputs.length === 0) {
      try {
        const preResult = await callGradioEndpoint(
          base,
          ['preprocess_image'],
          [imageInput],
          30000,
          false,
        );
        if (preResult.fileUrl) {
          promptImageInput = {
            url: preResult.fileUrl,
            meta: {_type: 'gradio.FileData'},
          };
        }
      } catch {
        // Continuar con la imagen original
      }
    }

    const safeSeed = Math.max(0, Math.min(2147483647, Math.floor(Number(seed) || 0)));
    const safeMeshSimplify = Math.max(0.8, Math.min(0.98, Number(meshSimplify) || 0.95));
    const safeTex = Number(textureSize) === 2048 ? 2048 : 1024;

    const {fileUrl: glbRawUrl, lastStatus} = await callGradioEndpoint(
      base,
      ['generate_and_extract_glb', 'generate_glb'],
      [
        promptImageInput,
        multiImageInputs,
        safeSeed,
        7.5,
        12,
        3,
        12,
        'stochastic',
        safeMeshSimplify,
        safeTex,
      ],
      120000,
      true,
    );

    if (!glbRawUrl) {
      throw new Error(
        `El endpoint ${parsedUrl.hostname} agotó su cuota, está en cola o rechazó la petición (HTTP ${lastStatus || 503}). Puedes continuar offline sin límite.`,
      );
    }

    const safeGlbUrl = validateSafeRemoteAssetUrl(glbRawUrl, base);
    const glbFetch = await fetchWithTimeout(safeGlbUrl, {}, 45000);
    if (!glbFetch.ok) {
      throw new Error(`No se pudo descargar el GLB generado por TRELLIS.1 (${glbFetch.status}).`);
    }

    const arrBuf = await glbFetch.arrayBuffer();
    if (arrBuf.byteLength > 45 * 1024 * 1024) {
      throw new Error('El GLB remoto supera el límite seguro de 45 MB.');
    }

    const glbBuf = Buffer.from(arrBuf);
    if (glbBuf.byteLength < 12 || glbBuf.readUInt32LE(0) !== 0x46546c67) {
      throw new Error('El archivo devuelto por el servidor TRELLIS.1 no es un GLB binario válido.');
    }

    res.json({
      glbBase64: glbBuf.toString('base64'),
      byteLength: glbBuf.byteLength,
      fileName: 'trellis1_modelo.glb',
      sourceSpace: parsedUrl.hostname,
      license: 'MIT (microsoft/TRELLIS)',
    });
  } catch (err: unknown) {
    res.status(502).json({
      error:
        err instanceof Error
          ? err.message
          : 'Error consultando plugin TRELLIS.1.',
    });
  }
});

app.get('/api/app-source-zip', async (_req, res) => {
  try {
    const workspaceRoot = path.resolve(__dirname);
    const zip = new JSZip();
    const excludedDirs = new Set(['node_modules', 'dist', '.git', '.aistudio', '.next', 'coverage']);
    const excludedFiles = new Set(['.env', '.env.local', '.DS_Store']);

    const walkAndAdd = (dirPath: string, relBase = '') => {
      const entries = fs.readdirSync(dirPath, {withFileTypes: true});
      for (const entry of entries) {
        if (entry.name.startsWith('.env')) continue;
        if (excludedFiles.has(entry.name)) continue;
        const fullPath = path.resolve(dirPath, entry.name);
        if (!fullPath.startsWith(workspaceRoot + path.sep)) continue;
        const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;

        if (entry.isDirectory()) {
          if (excludedDirs.has(entry.name)) continue;
          walkAndAdd(fullPath, relPath);
        } else if (entry.isFile()) {
          if (entry.name.endsWith('.log') || entry.name.endsWith('.zip')) continue;
          const stat = fs.statSync(fullPath);
          if (stat.size <= 15 * 1024 * 1024) {
            zip.file(relPath, fs.readFileSync(fullPath));
          }
        }
      }
    };

    walkAndAdd(workspaceRoot);
    const zipBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: {level: 6},
    });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="micro3d_studio_app_source.zip"');
    res.send(zipBuffer);
  } catch (err: unknown) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Error generando el paquete ZIP del código fuente.',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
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
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  /* solo en la máquina local: el servidor reenvía imágenes a servicios externos y no debe quedar abierto en la red */
  const HOST = process.env.MICRO3D_HOST || '127.0.0.1';
  app.listen(PORT, HOST, () => {
    console.log(`MICRO3D STUDIO en http://${HOST}:${PORT}`);
  });
}

startServer();
