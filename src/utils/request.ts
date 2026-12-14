import { resolveMockChartApi } from '@/mocks/charts';
import { isApiResponse } from '@/types/api';
import type { TypeGuard } from '@/types/api';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;

export interface RequestConfig {
  baseURL?: string;
  timeout?: number;
  headers?: Record<string, string>;
  useMockFallback?: boolean;
}

export interface RequestOptions<T> {
  method?: HttpMethod;
  params?: QueryParams;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeout?: number;
  isData: TypeGuard<T>;
}

export type GetRequestOptions<T> = Omit<RequestOptions<T>, 'method' | 'body'>;
export type MutateRequestOptions<T> = Omit<RequestOptions<T>, 'method'>;

export interface RequestClient {
  <T>(url: string, options: RequestOptions<T>): Promise<T>;
  get: <T>(url: string, options: GetRequestOptions<T>) => Promise<T>;
  post: <T>(url: string, options: MutateRequestOptions<T>) => Promise<T>;
  put: <T>(url: string, options: MutateRequestOptions<T>) => Promise<T>;
  patch: <T>(url: string, options: MutateRequestOptions<T>) => Promise<T>;
  delete: <T>(url: string, options: MutateRequestOptions<T>) => Promise<T>;
}

export class RequestError extends Error {
  readonly status?: number;
  readonly code?: number;

  constructor(message: string, detail?: { status?: number; code?: number }) {
    super(message);
    this.name = 'RequestError';
    if (detail?.status !== undefined) {
      this.status = detail.status;
    }
    if (detail?.code !== undefined) {
      this.code = detail.code;
    }
  }
}

function resolveUrl(baseURL: string | undefined, path: string, params?: QueryParams): string {
  const isAbsolute = /^https?:\/\//i.test(path);
  let fullUrl = path;

  if (!isAbsolute && baseURL) {
    const cleanBase = baseURL.replace(/\/+$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    fullUrl = `${cleanBase}${cleanPath}`;
  }

  if (!params) return fullUrl;

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      search.append(key, String(value));
    }
  }

  const queryString = search.toString();
  if (!queryString) return fullUrl;

  const separator = fullUrl.includes('?') ? '&' : '?';
  return `${fullUrl}${separator}${queryString}`;
}

export function createRequest(defaults: RequestConfig = {}): RequestClient {
  async function send<T>(url: string, options: RequestOptions<T>): Promise<T> {
    const {
      method = 'GET',
      params,
      body,
      headers,
      signal: externalSignal,
      timeout = defaults.timeout,
      isData,
    } = options;

    const fullUrl = resolveUrl(defaults.baseURL, url, params);
    const mergedHeaders: Record<string, string> = {
      ...defaults.headers,
      ...headers,
    };

    const init: RequestInit = { method };

    if (body !== undefined) {
      if (body instanceof FormData || typeof body === 'string') {
        init.body = body;
      } else {
        if (!('Content-Type' in mergedHeaders) && !('content-type' in mergedHeaders)) {
          mergedHeaders['Content-Type'] = 'application/json';
        }
        init.body = JSON.stringify(body);
      }
    }

    if (Object.keys(mergedHeaders).length > 0) {
      init.headers = mergedHeaders;
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let removeAbortListener: (() => void) | null = null;

    if (timeout !== undefined && timeout > 0) {
      const controller = new AbortController();

      if (externalSignal) {
        if (externalSignal.aborted) {
          controller.abort(externalSignal.reason);
        } else {
          const onExternalAbort = () => controller.abort(externalSignal.reason);
          externalSignal.addEventListener('abort', onExternalAbort, { once: true });
          removeAbortListener = () =>
            externalSignal.removeEventListener('abort', onExternalAbort);
        }
      }

      timeoutId = setTimeout(() => {
        controller.abort(new RequestError(`请求超时 (${timeout}ms)`));
      }, timeout);

      init.signal = controller.signal;
    } else if (externalSignal) {
      init.signal = externalSignal;
    }

    try {
      let raw: unknown;

      if (defaults.useMockFallback && method === 'GET') {
        const mockPayload = await resolveMockChartApi(fullUrl, init.signal ?? undefined);
        if (mockPayload !== undefined) {
          raw = mockPayload;
        }
      }

      if (raw === undefined) {
        const response = await fetch(fullUrl, init);
        if (!response.ok) {
          throw new RequestError(`HTTP ${response.status}`, { status: response.status });
        }
        raw = await response.json();
      }

      if (!isApiResponse(raw, isData)) {
        throw new RequestError('接口响应数据结构不符合预期');
      }

      if (raw.code !== 0) {
        throw new RequestError(raw.message || `接口业务异常 (${raw.code})`, {
          code: raw.code,
        });
      }

      return raw.data;
    } finally {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
      removeAbortListener?.();
    }
  }

  return Object.assign(send, {
    get: <T>(url: string, options: GetRequestOptions<T>) =>
      send(url, { ...options, method: 'GET' }),
    post: <T>(url: string, options: MutateRequestOptions<T>) =>
      send(url, { ...options, method: 'POST' }),
    put: <T>(url: string, options: MutateRequestOptions<T>) =>
      send(url, { ...options, method: 'PUT' }),
    patch: <T>(url: string, options: MutateRequestOptions<T>) =>
      send(url, { ...options, method: 'PATCH' }),
    delete: <T>(url: string, options: MutateRequestOptions<T>) =>
      send(url, { ...options, method: 'DELETE' }),
  });
}

const baseURL = (import.meta.env.VITE_BASE_URL ?? '').trim();
const useMockFallback = import.meta.env.PROD && !baseURL;

export const request = createRequest(
  baseURL ? { baseURL } : { useMockFallback }
);
