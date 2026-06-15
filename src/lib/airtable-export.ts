import { AirtableError } from "@/lib/airtable-mock";

export type ExportableTask = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  assigneeName: string | null;
};

export type ExportResult = {
  total: number;
  succeeded: string[];
  failed: { id: string; error: string }[];
};

/** Decide if an error is worth retrying. Transient = yes; permanent (4xx) = no. */
export function isRetryable(err: unknown): boolean {
  if (err instanceof AirtableError) {
    // rate-limit (429), server-error (5xx), network (0) are transient.
    // any other 4xx is permanent and must NOT be retried.
    if (err.statusCode === 429 || err.statusCode === 0) return true;
    if (err.statusCode >= 500) return true;
    return false;
  }
  // Real airtable lib sets `statusCode` / `error`; treat unknown as non-retryable.
  const sc = (err as { statusCode?: number })?.statusCode;
  if (typeof sc === "number") {
    return sc === 429 || sc === 0 || sc >= 500;
  }
  return false;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Run an operation with bounded exponential backoff on transient errors. */
export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: { retries?: number; baseDelayMs?: number } = {},
): Promise<T> {
  const retries = opts.retries ?? 3;
  const base = opts.baseDelayMs ?? 100;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isRetryable(err) || attempt === retries) throw err;
      await sleep(base * 2 ** attempt);
    }
  }
  throw lastErr;
}

export function taskToFields(t: ExportableTask) {
  return {
    TaskId: t.id,
    Title: t.title,
    Description: t.description ?? "",
    Status: t.status,
    Assignee: t.assigneeName ?? "",
  };
}

/**
 * Upsert one task by TaskId so re-runs are idempotent. `upsert` should look up
 * an existing record by TaskId and create-or-update accordingly.
 */
export async function exportTasks(
  tasks: ExportableTask[],
  upsert: (fields: Record<string, unknown>, taskId: string) => Promise<void>,
): Promise<ExportResult> {
  const result: ExportResult = {
    total: tasks.length,
    succeeded: [],
    failed: [],
  };
  for (const t of tasks) {
    try {
      await withRetry(() => upsert(taskToFields(t), t.id));
      result.succeeded.push(t.id);
    } catch (err) {
      // one bad record must not fail the whole export
      result.failed.push({ id: t.id, error: (err as Error).message });
    }
  }
  return result;
}
