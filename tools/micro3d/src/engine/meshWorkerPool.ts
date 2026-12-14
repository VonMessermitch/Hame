/**
 * Pool de hilos nativo (Web Workers con Transferables).
 * Reemplazo moderno ESM/Vite para threads.js, aprovechando múltiples núcleos
 * en PC y móviles (p.ej. Snapdragon 695 8 hilos) con respaldo automático en CPU/RAM.
 */

import {
  computeDistanceAndReliefTask,
  computeProceduralRefineTask,
  computeTaubinSmoothTask,
  type DistanceReliefInput,
  type ProceduralRefineInput,
  type TaubinSmoothInput,
  type WorkerTaskType,
} from './meshWorker';

interface PendingTask {
  id: number;
  type: WorkerTaskType;
  payload: unknown;
  transfer: Transferable[];
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}

interface WorkerSlot {
  worker: Worker;
  busy: boolean;
  currentTask: PendingTask | null;
}

export interface WorkerRuntimeStats {
  threadsAvailable: number;
  poolSize: number;
  workersSupported: boolean;
  tasksCompleted: number;
  lastTaskMs: number;
}

const MAX_POOL_WORKERS = 4;

class NativeMeshWorkerPool {
  private slots: WorkerSlot[] = [];
  private queue: PendingTask[] = [];
  private nextId = 1;
  private initialized = false;
  private workersSupported = typeof Worker !== 'undefined';
  private tasksCompleted = 0;
  private lastTaskMs = 0;

  private ensureInit() {
    if (this.initialized) return;
    this.initialized = true;

    if (!this.workersSupported) return;

    const cores =
      typeof navigator !== 'undefined' && navigator.hardwareConcurrency
        ? navigator.hardwareConcurrency
        : 2;
    const count = Math.min(MAX_POOL_WORKERS, Math.max(1, cores));

    try {
      for (let i = 0; i < count; i++) {
        const w = new Worker(new URL('./meshWorker.ts', import.meta.url), {
          type: 'module',
        });
        const slot: WorkerSlot = {worker: w, busy: false, currentTask: null};

        w.onmessage = (e: MessageEvent) => {
          const {id, ok, result, error} = e.data as {
            id: number;
            ok: boolean;
            result?: unknown;
            error?: string;
          };
          const task = slot.currentTask;
          slot.busy = false;
          slot.currentTask = null;

          if (task && task.id === id) {
            this.tasksCompleted++;
            if (ok) task.resolve(result);
            else task.reject(new Error(error || 'Error ejecutando tarea en hilo Worker.'));
          }
          this.dispatchNext();
        };

        w.onerror = () => {
          const task = slot.currentTask;
          slot.busy = false;
          slot.currentTask = null;
          if (task) {
            // Respaldo transparente en hilo principal si el worker falla
            try {
              const fallbackRes = this.runInlineSync(task.type, task.payload);
              task.resolve(fallbackRes);
            } catch (err) {
              task.reject(err);
            }
          }
          this.dispatchNext();
        };

        this.slots.push(slot);
      }
    } catch {
      this.workersSupported = false;
      this.slots = [];
    }
  }

  private runInlineSync(type: WorkerTaskType, payload: unknown): unknown {
    if (type === 'DISTANCE_AND_RELIEF') {
      return computeDistanceAndReliefTask(payload as DistanceReliefInput);
    }
    if (type === 'TAUBIN_SMOOTH') {
      return computeTaubinSmoothTask(payload as TaubinSmoothInput);
    }
    if (type === 'PROCEDURAL_REFINE') {
      return computeProceduralRefineTask(payload as ProceduralRefineInput);
    }
    throw new Error(`Tipo de tarea no soportado: ${type}`);
  }

  private dispatchNext() {
    if (this.queue.length === 0) return;
    const freeSlot = this.slots.find((s) => !s.busy);
    if (!freeSlot) return;

    const task = this.queue.shift()!;
    freeSlot.busy = true;
    freeSlot.currentTask = task;
    freeSlot.worker.postMessage(
      {id: task.id, type: task.type, payload: task.payload},
      task.transfer,
    );
  }

  async runTask<T>(
    type: WorkerTaskType,
    payload: unknown,
    transfer: Transferable[] = [],
    useWorkers = true,
  ): Promise<T> {
    const start = performance.now();

    if (!useWorkers) {
      const res = this.runInlineSync(type, payload) as T;
      this.tasksCompleted++;
      this.lastTaskMs = Math.round(performance.now() - start);
      return res;
    }

    this.ensureInit();

    if (!this.workersSupported || this.slots.length === 0) {
      const res = this.runInlineSync(type, payload) as T;
      this.tasksCompleted++;
      this.lastTaskMs = Math.round(performance.now() - start);
      return res;
    }

    const result = await new Promise<T>((resolve, reject) => {
      const id = this.nextId++;
      this.queue.push({
        id,
        type,
        payload,
        transfer,
        resolve: resolve as (v: unknown) => void,
        reject,
      });
      this.dispatchNext();
    });

    this.lastTaskMs = Math.round(performance.now() - start);
    return result;
  }

  getStats(): WorkerRuntimeStats {
    const cores =
      typeof navigator !== 'undefined' && navigator.hardwareConcurrency
        ? navigator.hardwareConcurrency
        : 2;
    return {
      threadsAvailable: cores,
      poolSize: this.slots.length || Math.min(MAX_POOL_WORKERS, Math.max(1, cores)),
      workersSupported: this.workersSupported,
      tasksCompleted: this.tasksCompleted,
      lastTaskMs: this.lastTaskMs,
    };
  }
}

export const meshWorkerPool = new NativeMeshWorkerPool();
