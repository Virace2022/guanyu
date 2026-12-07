type Status = 'ready' | 'applied' | 'waiting' | 'idle' | 'unmatched' | 'error';
interface Entry { category: string; name: string; enabled: boolean; results: Map<string, string> }
export interface DiagnosticError { key: string; id: string; category: string; name: string; stage: string; detail: string; dismissed: boolean }
const entries = new Map<string, Entry>();
const errors = new Map<string, DiagnosticError>();
const listeners = new Set<(value: DiagnosticError[]) => void>();
let running = false;
let verbose = false;

function publishErrors() {
  const value = [...errors.values()].filter(item => !item.dismissed);
  for (const listener of listeners) listener(value);
}

function reportError(id: string, category: string, name: string, stage: string, detail: string) {
  const key = `${id}:${stage}`;
  if (errors.get(key)?.detail === detail) return false;
  errors.set(key, { key, id, category, name, stage, detail, dismissed: false });
  publishErrors();
  return true;
}

export const diagnostics = {
  get verbose() { return verbose; },
  start(version: string) {
    entries.clear(); errors.clear(); running = true; verbose = false; publishErrors();
    console.info(`%c><(((°>  观鱼 v${version}`, 'color:#ff5d23;font-weight:bold');
  },
  setVerbose(value: boolean) {
    if (verbose === value) return;
    verbose = value;
    if (verbose) for (const entry of entries.values()) entry.results.clear();
  },
  enable(id: string, category: string, name: string, enabled = true) {
    if (!running) return;
    const previous = entries.get(id);
    if (previous?.enabled === enabled) return;
    entries.set(id, { category, name, enabled, results: new Map() });
    if (!enabled) {
      for (const [key, error] of errors) if (error.id === id) errors.delete(key);
      publishErrors();
    }
  },
  report(id: string, status: Status, detail: string, stage = '适配') {
    const entry = entries.get(id);
    if (!running || !entry?.enabled) return;
    const prefix = `[观鱼][${entry.category}][${entry.name}][${stage}]`;
    if (status === 'error') {
      if (reportError(id, entry.category, entry.name, stage, detail)) console.error(`${prefix} ${detail}`);
      entry.results.delete(stage);
      return;
    }
    if (status === 'waiting' || status === 'unmatched') return;
    if (errors.delete(`${id}:${stage}`)) publishErrors();
    if (!verbose || status === 'idle') return;
    const signature = `${status}:${detail}`;
    if (entry.results.get(stage) === signature) return;
    entry.results.set(stage, signature);
    console.info(`${prefix} ${detail}`);
  },
  failure(scope: string, cause: unknown) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    if (reportError(`failure.${scope}`, '运行', scope, '执行', detail)) console.error(`[观鱼][${scope}] ${detail}`);
  },
  subscribeErrors(listener: (value: DiagnosticError[]) => void) {
    listeners.add(listener);
    listener([...errors.values()].filter(item => !item.dismissed));
    return () => { listeners.delete(listener); };
  },
  dismissError(key: string) {
    const value = errors.get(key);
    if (value) { value.dismissed = true; publishErrors(); }
  },
  stop() { running = false; entries.clear(); errors.clear(); publishErrors(); },
};
