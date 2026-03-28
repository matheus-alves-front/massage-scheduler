import { env } from "@/shared/lib/env";

export type ApiErrorShape = {
  code?: string;
  message?: string;
  details?: unknown;
};

export class ApiError extends Error {
  readonly status: number;
  readonly body?: ApiErrorShape;

  constructor(input: { status: number; message: string; body?: ApiErrorShape }) {
    super(input.message);
    this.name = "ApiError";
    this.status = input.status;
    this.body = input.body;
  }
}

export function apiUrl(path: string) {
  return `${env.apiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { json?: unknown; noAuthCookie?: boolean },
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.json !== undefined) headers.set("Content-Type", "application/json");

  const res = await fetch(apiUrl(path), {
    ...init,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
    headers,
    credentials: init?.noAuthCookie ? "omit" : "include",
  });

  const contentType = res.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const body = isJson ? ((await res.json()) as unknown) : await res.text();

  if (!res.ok) {
    const errBody = isJson ? (body as ApiErrorShape) : undefined;
    throw new ApiError({
      status: res.status,
      message:
        (errBody && typeof errBody.message === "string" && errBody.message) ||
        `Request failed: ${res.status}`,
      body: errBody,
    });
  }

  return body as T;
}

