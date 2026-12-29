/**
 * Cliente HTTP para a API .NET.
 *
 * O access token fica em memória (AuthProvider) e também é registrado neste
 * módulo via `setApiToken` para que todas as chamadas autenticadas enviem
 * automaticamente o header `Authorization: Bearer <token>`.
 * O refresh token fica em cookie httpOnly e é tratado pelas rotas BFF.
 */

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5295";

let inMemoryToken: string | null = null;

export function setApiToken(token: string | null) {
  inMemoryToken = token;
}

export function getApiToken(): string | null {
  return inMemoryToken;
}

export interface ApiError {
  code: string;
  title: string;
  detail?: string;
  status: number;
  errors?: Record<string, string[]>;
}

export class ApiException extends Error {
  constructor(public readonly error: ApiError) {
    super(error.detail ?? error.title);
    this.name = "ApiException";
  }
}

interface RequestOptions extends RequestInit {
  accessToken?: string | null;
  /** Impede nova tentativa de refresh em caso de 401 (evita loop). */
  skipAuthRetry?: boolean;
}

async function tryRefreshSession(): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/refresh", { method: "POST" });
    if (!res.ok) return null;
    const data = (await res.json()) as { accessToken?: string };
    if (!data.accessToken) return null;
    inMemoryToken = data.accessToken;
    return data.accessToken;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { accessToken, headers, skipAuthRetry, ...rest } = options;

  const execute = async (token: string | null) =>
    fetch(`${API_URL}${path}`, {
      ...rest,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      credentials: "include",
    });

  let response = await execute(accessToken ?? inMemoryToken);

  // Sessão expirada: tenta renovar via BFF e repete a chamada uma única vez.
  if (
    response.status === 401 &&
    !skipAuthRetry &&
    !accessToken &&
    !path.startsWith("/api/v1/auth/")
  ) {
    const renewed = await tryRefreshSession();
    if (renewed) {
      response = await execute(renewed);
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson =
    contentType.includes("application/json") ||
    contentType.includes("problem+json");

  const body = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const error: ApiError = isJson
      ? {
          code: body.code ?? "UNKNOWN_ERROR",
          title: body.title ?? "Erro",
          detail: body.detail,
          status: response.status,
          errors: body.errors,
        }
      : {
          code: "UNKNOWN_ERROR",
          title: "Erro",
          detail: typeof body === "string" ? body : undefined,
          status: response.status,
        };
    throw new ApiException(error);
  }

  return body as T;
}
