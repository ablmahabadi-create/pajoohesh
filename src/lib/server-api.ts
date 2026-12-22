import "server-only";

export const SERVER_API_BASE_URL =
  process.env.API_BASE_URL?.replace(/\/$/, "") ||
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:8000/api/v1";

export type ServerResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

export async function serverFetch<T>(
  path: string,
  options: { revalidate?: number; signal?: AbortSignal } = {},
): Promise<ServerResult<T>> {
  if (!path.startsWith("/") || path.startsWith("//")) {
    return { ok: false, status: 0, message: "Invalid API path." };
  }
  const url = `${SERVER_API_BASE_URL}${path}`;
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: options.signal,
      next:
        options.revalidate !== undefined
          ? { revalidate: options.revalidate }
          : undefined,
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: `API responded with status ${response.status}.`,
      };
    }
    return { ok: true, data: (await response.json()) as T };
  } catch {
    return {
      ok: false,
      status: 0,
      message: "The PajouhNama API is unreachable.",
    };
  }
}
