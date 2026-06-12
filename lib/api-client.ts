type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type QueryValue = string | number | boolean | null | undefined;

type RequestOptions = Omit<RequestInit, "body" | "method"> & {
  query?: Record<string, QueryValue | QueryValue[]>;
};

type RequestWithBodyOptions<TBody> = RequestOptions & {
  body?: TBody;
};

export class ApiError<TResponse = unknown> extends Error {
  status: number;
  response: TResponse | null;

  constructor(status: number, message: string, response: TResponse | null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.response = response;
  }
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

const buildUrl = (path: string, query?: RequestOptions["query"]) => {
  const isAbsoluteUrl = /^https?:\/\//i.test(path);
  const baseUrl = isAbsoluteUrl ? path : `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const url = new URL(baseUrl, typeof window === "undefined" ? "http://localhost" : window.location.origin);

  Object.entries(query ?? {}).forEach(([key, value]) => {
    const values = Array.isArray(value) ? value : [value];

    values.forEach((item) => {
      if (item !== null && item !== undefined) {
        url.searchParams.append(key, String(item));
      }
    });
  });

  if (!isAbsoluteUrl && !API_BASE_URL) {
    return `${url.pathname}${url.search}`;
  }

  return url.toString();
};

const parseResponse = async <TResponse>(response: Response): Promise<TResponse | null> => {
  if (response.status === 204) {
    return null;
  }

  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as TResponse;
  } catch {
    return text as TResponse;
  }
};

const buildHeaders = (headers: HeadersInit | undefined, hasJsonBody: boolean) => {
  const requestHeaders = new Headers(headers);

  if (hasJsonBody && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  return requestHeaders;
};

const request = async <TResponse, TBody = unknown>(
  method: HttpMethod,
  path: string,
  options: RequestWithBodyOptions<TBody> = {}
) => {
  const { body, headers, query, ...requestOptions } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const hasJsonBody = body !== undefined && !isFormData;
  const response = await fetch(buildUrl(path, query), {
    ...requestOptions,
    method,
    headers: buildHeaders(headers, hasJsonBody),
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const data = await parseResponse<TResponse>(response);

  if (!response.ok) {
    const message =
      data && typeof data === "object" && "message" in data && typeof data.message === "string"
        ? data.message
        : response.statusText || "API request failed";

    throw new ApiError(response.status, message, data);
  }

  return data as TResponse;
};

export const apiClient = {
  GET: <TResponse>(path: string, options?: RequestOptions) => request<TResponse>("GET", path, options),
  POST: <TResponse, TBody = unknown>(path: string, body?: TBody, options?: RequestOptions) =>
    request<TResponse, TBody>("POST", path, { ...options, body }),
  PUT: <TResponse, TBody = unknown>(path: string, body?: TBody, options?: RequestOptions) =>
    request<TResponse, TBody>("PUT", path, { ...options, body }),
  PATCH: <TResponse, TBody = unknown>(path: string, body?: TBody, options?: RequestOptions) =>
    request<TResponse, TBody>("PATCH", path, { ...options, body }),
  DELETE: <TResponse>(path: string, options?: RequestOptions) => request<TResponse>("DELETE", path, options),
};
