export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export type TypeGuard<T> = (value: unknown) => value is T;

export function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

export function isApiResponse<T>(
  value: unknown,
  isData: TypeGuard<T>
): value is ApiResponse<T> {
  return (
    isObject(value) &&
    'code' in value &&
    typeof value.code === 'number' &&
    'message' in value &&
    typeof value.message === 'string' &&
    'data' in value &&
    isData(value.data)
  );
}

export function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException || error instanceof Error) &&
    error.name === 'AbortError'
  );
}
