import Airtable from "airtable";

export function getAirtableTable() {
  const apiKey = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  const tableName = process.env.AIRTABLE_TABLE_NAME || "Tasks";
  if (!apiKey || !baseId) {
    throw new Error("AIRTABLE_API_KEY and AIRTABLE_BASE_ID are required");
  }
  const base = new Airtable({ apiKey }).base(baseId);
  return base(tableName);
}

/** Find existing record by TaskId, then update or create — makes re-runs idempotent. */
export async function upsertByTaskId(
  fields: Record<string, unknown>,
  taskId: string,
): Promise<void> {
  const table = getAirtableTable();
  const existing = await table
    .select({ filterByFormula: `{TaskId} = '${taskId}'`, maxRecords: 1 })
    .firstPage();

  if (existing.length > 0) {
    await table.update(existing[0].id, fields);
  } else {
    await table.create(fields);
  }
}
