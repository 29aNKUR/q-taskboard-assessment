import { describe, it, expect, beforeEach } from "vitest";
import { AirtableMockClient } from "@/lib/airtable-mock";
import {
  exportTasks,
  isRetryable,
  type ExportableTask,
} from "@/lib/airtable-export";

const tasks: ExportableTask[] = [
  {
    id: "t1",
    title: "A",
    description: null,
    status: "todo",
    assigneeName: null,
  },
  {
    id: "t2",
    title: "B",
    description: "desc",
    status: "done",
    assigneeName: "Meera",
  },
];

describe("isRetryable", () => {
  it("retries rate-limit, server, network errors", () => {
    expect(isRetryable({ statusCode: 429 })).toBe(true);
    expect(isRetryable({ statusCode: 500 })).toBe(true);
    expect(isRetryable({ statusCode: 0 })).toBe(true);
  });
  it("does not retry permanent 4xx errors", () => {
    expect(isRetryable({ statusCode: 422 })).toBe(false);
    expect(isRetryable({ statusCode: 404 })).toBe(false);
  });
});

describe("exportTasks", () => {
  let client: AirtableMockClient;
  // upsert keyed on TaskId via the mock's id-based upsert
  const upsert = (fields: Record<string, unknown>, taskId: string) =>
    client.create({ id: taskId, fields }).then(() => undefined);

  beforeEach(() => {
    client = new AirtableMockClient();
  });

  it("exports all tasks", async () => {
    const res = await exportTasks(tasks, upsert);
    expect(res.succeeded.length).toBe(2);
    expect(client.__getRecordCount()).toBe(2);
  });

  it("is idempotent — running twice does not duplicate", async () => {
    await exportTasks(tasks, upsert);
    await exportTasks(tasks, upsert);
    expect(client.__getRecordCount()).toBe(2);
  });

  it("does not fail the whole export if one record fails", async () => {
    const flaky = (fields: Record<string, unknown>, taskId: string) => {
      if (taskId === "t1") return Promise.reject(new Error("boom"));
      return client.create({ id: taskId, fields }).then(() => undefined);
    };
    const res = await exportTasks(tasks, flaky);
    expect(res.succeeded).toContain("t2");
    expect(res.failed.map((f) => f.id)).toContain("t1");
  });
});
