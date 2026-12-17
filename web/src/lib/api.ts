/**
 * Cliente HTTP para a API .NET.
 * O access token é passado explicitamente (fica em memória no AuthContext).
 * O refresh token fica em cookie httpOnly e é tratado pelas rotas BFF.
 */

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5295";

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
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { accessToken, headers, ...rest } = options;

  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    credentials: "include",
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json") || contentType.includes("problem+json");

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