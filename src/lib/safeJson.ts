export interface SafeJsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  rawText: string;
}

export async function parseJsonSafe<T = Record<string, unknown>>(
  resp: Response
): Promise<SafeJsonResult<T>> {
  const rawText = await resp.text();
  if (!rawText) {
    return { ok: resp.ok, status: resp.status, data: null, rawText: '' };
  }
  try {
    const data = JSON.parse(rawText) as T;
    return { ok: resp.ok, status: resp.status, data, rawText };
  } catch {
    return { ok: false, status: resp.status, data: null, rawText };
  }
}
