import * as ort from 'onnxruntime-web';

import type { PdfTextBox } from './extractParagraphs';

export type AiLayoutClass =
  | 'title'
  | 'plain text'
  | 'abandon'
  | 'figure'
  | 'figure_caption'
  | 'table'
  | 'table_caption'
  | 'table_footnote'
  | 'isolate_formula'
  | 'formula_caption';

export type AiLayoutBackend = 'webgpu' | 'wasm';

export interface AiLayoutBox {
  label: AiLayoutClass;
  confidence: number;
  box: PdfTextBox;
}

const DOCSTRUCT_LABELS: readonly AiLayoutClass[] = [
  'title',
  'plain text',
  'abandon',
  'figure',
  'figure_caption',
  'table',
  'table_caption',
  'table_footnote',
  'isolate_formula',
  'formula_caption',
];

const MODEL_ID = 'doclayout_yolo_docstructbench_imgsz1024.onnx';
const MODEL_URLS = [
  'https://huggingface.co/wybxc/DocLayout-YOLO-DocStructBench-onnx/resolve/main/doclayout_yolo_docstructbench_imgsz1024.onnx',
  'https://hf-mirror.com/wybxc/DocLayout-YOLO-DocStructBench-onnx/resolve/main/doclayout_yolo_docstructbench_imgsz1024.onnx',
];

const INPUT_SIZE = 1024;
const IDB_NAME = 'tf-pdf-ai-models';
const IDB_STORE = 'models';

let activeSession: ort.InferenceSession | null = null;
let activeBackend: AiLayoutBackend | null = null;
let initPromise: Promise<AiLayoutBackend> | null = null;
let inferenceQueue: Promise<unknown> = Promise.resolve();

function openModelDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

async function getCachedModelBytes(): Promise<ArrayBuffer | null> {
  try {
    const db = await openModelDb();
    return await new Promise<ArrayBuffer | null>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(MODEL_ID);
      req.onsuccess = () => {
        db.close();
        const val = req.result;
        resolve(val instanceof ArrayBuffer && val.byteLength > 1_000_000 ? val : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

async function saveCachedModelBytes(buffer: ArrayBuffer): Promise<void> {
  try {
    const db = await openModelDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(buffer, MODEL_ID);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Failed to cache model'));
      };
    });
  } catch {
    // Non-fatal if browser storage quota rejects caching.
  }
}

export async function isAiLayoutModelCached(): Promise<boolean> {
  const cached = await getCachedModelBytes();
  return cached !== null;
}

async function downloadAiLayoutModel(onProgress?: (pct: number) => void): Promise<ArrayBuffer> {
  let lastError: unknown = null;

  for (const url of MODEL_URLS) {
    try {
      const response = await fetch(url, { redirect: 'follow' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const contentLength = Number(response.headers.get('content-length') || 0);
      if (!response.body) {
        const buffer = await response.arrayBuffer();
        onProgress?.(100);
        await saveCachedModelBytes(buffer);
        return buffer;
      }

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          if (contentLength > 0) {
            onProgress?.(Math.min(99, Math.round((received / contentLength) * 100)));
          }
        }
      }

      const merged = new Uint8Array(received);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }

      if (merged.byteLength < 10_000_000) {
        throw new Error(`Downloaded model too small (${merged.byteLength} bytes)`);
      }

      onProgress?.(100);
      const buffer = merged.buffer;
      await saveCachedModelBytes(buffer);
      return buffer;
    } catch (error) {
      lastError = error;
      console.warn(`[PDF AI] Failed to download model from ${url}:`, error);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Failed to download AI layout model');
}

export function getAiLayoutBackend(): AiLayoutBackend | null {
  return activeBackend;
}

export function isAiLayoutReady(): boolean {
  return activeSession !== null;
}

export async function initAiLayoutSession(
  onProgress?: (pct: number) => void
): Promise<AiLayoutBackend> {
  if (activeSession && activeBackend) {
    onProgress?.(100);
    return activeBackend;
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    ort.env.wasm.wasmPaths = chrome.runtime.getURL('ort/');
    ort.env.wasm.simd = true;
    ort.env.wasm.numThreads = 1;

    let modelBytes = await getCachedModelBytes();
    if (modelBytes) {
      onProgress?.(100);
    } else {
      modelBytes = await downloadAiLayoutModel(onProgress);
    }

    const bytesView = new Uint8Array(modelBytes);
    const hasWebGpu = Boolean((navigator as Navigator & { gpu?: unknown }).gpu);

    if (hasWebGpu) {
      try {
        const gpuSession = await ort.InferenceSession.create(bytesView, {
          executionProviders: ['webgpu'],
          graphOptimizationLevel: 'all',
        });
        activeSession = gpuSession;
        activeBackend = 'webgpu';
        return 'webgpu';
      } catch (gpuError) {
        console.warn('[PDF AI] WebGPU unavailable or unsupported, falling back to WASM SIMD:', gpuError);
      }
    }

    const wasmSession = await ort.InferenceSession.create(bytesView, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    });
    activeSession = wasmSession;
    activeBackend = 'wasm';
    return 'wasm';
  })();

  try {
    return await initPromise;
  } catch (error) {
    initPromise = null;
    throw error;
  }
}

function preprocessCanvasToBgrTensor(sourceCanvas: HTMLCanvasElement): {
  tensor: ort.Tensor;
  gain: number;
  padX: number;
  padY: number;
  origW: number;
  origH: number;
} {
  const origW = sourceCanvas.width;
  const origH = sourceCanvas.height;
  const gain = Math.min(INPUT_SIZE / origW, INPUT_SIZE / origH);
  const resizedW = Math.round(origW * gain);
  const resizedH = Math.round(origH * gain);
  const padX = Math.floor((INPUT_SIZE - resizedW) / 2);
  const padY = Math.floor((INPUT_SIZE - resizedH) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = INPUT_SIZE;
  canvas.height = INPUT_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to create preprocessing 2D context');
  }

  ctx.fillStyle = 'rgb(114, 114, 114)';
  ctx.fillRect(0, 0, INPUT_SIZE, INPUT_SIZE);
  ctx.drawImage(sourceCanvas, padX, padY, resizedW, resizedH);

  const pixels = ctx.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE).data;
  const planeSize = INPUT_SIZE * INPUT_SIZE;
  const floatData = new Float32Array(3 * planeSize);
  const gOffset = planeSize;
  const rOffset = planeSize * 2;

  // DocLayout-YOLO ONNX expects BGR channel order normalized to [0, 1]
  for (let i = 0; i < planeSize; i += 1) {
    const p = i * 4;
    floatData[i] = pixels[p + 2] / 255.0; // B
    floatData[gOffset + i] = pixels[p + 1] / 255.0; // G
    floatData[rOffset + i] = pixels[p] / 255.0; // R
  }

  return {
    tensor: new ort.Tensor('float32', floatData, [1, 3, INPUT_SIZE, INPUT_SIZE]),
    gain,
    padX,
    padY,
    origW,
    origH,
  };
}

function computeBoxIoU(a: PdfTextBox, b: PdfTextBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  if (inter <= 0) {
    return 0;
  }
  const areaA = a.width * a.height;
  const areaB = b.width * b.height;
  return inter / Math.max(1e-6, areaA + areaB - inter);
}

function decodeYoloDetections(
  rawData: Float32Array,
  dims: readonly number[],
  gain: number,
  padX: number,
  padY: number,
  origW: number,
  origH: number,
  confThreshold: number
): AiLayoutBox[] {
  const candidates: AiLayoutBox[] = [];

  let count = 0;
  let transposed = false;
  if (dims.length === 3 && dims[2] === 6) {
    count = dims[1];
  } else if (dims.length === 2 && dims[1] === 6) {
    count = dims[0];
  } else if (dims.length === 3 && dims[1] === 6 && dims[2] > 6) {
    count = dims[2];
    transposed = true;
  } else {
    count = Math.floor(rawData.length / 6);
  }

  for (let i = 0; i < count; i += 1) {
    const rawX1 = transposed ? rawData[i] : rawData[i * 6];
    const rawY1 = transposed ? rawData[count + i] : rawData[i * 6 + 1];
    const rawX2 = transposed ? rawData[count * 2 + i] : rawData[i * 6 + 2];
    const rawY2 = transposed ? rawData[count * 3 + i] : rawData[i * 6 + 3];
    const conf = transposed ? rawData[count * 4 + i] : rawData[i * 6 + 4];
    const clsIdx = Math.round(transposed ? rawData[count * 5 + i] : rawData[i * 6 + 5]);

    if (conf < confThreshold || clsIdx < 0 || clsIdx >= DOCSTRUCT_LABELS.length) {
      continue;
    }

    const x1 = Math.min(1, Math.max(0, (rawX1 - padX) / gain / origW));
    const y1 = Math.min(1, Math.max(0, (rawY1 - padY) / gain / origH));
    const x2 = Math.min(1, Math.max(0, (rawX2 - padX) / gain / origW));
    const y2 = Math.min(1, Math.max(0, (rawY2 - padY) / gain / origH));

    if (x2 - x1 < 0.015 || y2 - y1 < 0.008) {
      continue;
    }

    candidates.push({
      label: DOCSTRUCT_LABELS[clsIdx],
      confidence: conf,
      box: {
        x: x1,
        y: y1,
        width: x2 - x1,
        height: y2 - y1,
      },
    });
  }

  candidates.sort((a, b) => b.confidence - a.confidence);
  const kept: AiLayoutBox[] = [];
  for (const item of candidates) {
    const duplicated = kept.some(
      (existing) => existing.label === item.label && computeBoxIoU(existing.box, item.box) > 0.65
    );
    if (!duplicated) {
      kept.push(item);
    }
  }

  return kept;
}

export function detectPageLayout(
  sourceCanvas: HTMLCanvasElement,
  confThreshold = 0.25
): Promise<AiLayoutBox[]> {
  const runTask = async (): Promise<AiLayoutBox[]> => {
    const session = activeSession;
    if (!session) {
      return [];
    }

    const { tensor, gain, padX, padY, origW, origH } = preprocessCanvasToBgrTensor(sourceCanvas);
    let outputMap: ort.InferenceSession.OnnxValueMapType | null = null;

    try {
      const inputName = session.inputNames[0] || 'images';
      outputMap = await session.run({ [inputName]: tensor });
      const outputName = session.outputNames[0];
      const outputTensor = outputMap[outputName];
      if (!outputTensor) {
        return [];
      }

      const data = outputTensor.data as Float32Array;
      return decodeYoloDetections(
        data,
        outputTensor.dims,
        gain,
        padX,
        padY,
        origW,
        origH,
        confThreshold
      );
    } finally {
      tensor.dispose();
      if (outputMap) {
        for (const key of Object.keys(outputMap)) {
          try {
            outputMap[key]?.dispose();
          } catch {
            // Ignore disposal cleanup errors.
          }
        }
      }
    }
  };

  const next = inferenceQueue.then(runTask, runTask);
  inferenceQueue = next.catch(() => {});
  return next;
}
