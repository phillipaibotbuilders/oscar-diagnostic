type DebugEntry = {
  timestamp: number;
  direction: "req" | "res" | "err";
  method: string;
  url: string;
  status?: number;
  body?: string;
  error?: string;
  headersPresent?: { contentType: boolean; oscarKey: boolean };
};

type DebugState = {
  entries: DebugEntry[];
  successCount: number;
  failCount: number;
};

const state: DebugState = {
  entries: [],
  successCount: 0,
  failCount: 0,
};

const listeners = new Set<() => void>();

export function addDebugEntry(entry: DebugEntry) {
  state.entries = [...state.entries.slice(-19), entry];
  if (entry.direction === "res" && entry.status && entry.status >= 200 && entry.status < 300) {
    state.successCount++;
  } else if (entry.direction === "err" || (entry.direction === "res" && entry.status && entry.status >= 400)) {
    state.failCount++;
  }
  listeners.forEach((fn) => fn());
}

export function getDebugState(): DebugState {
  return state;
}

export function subscribeDebug(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
