/** The server answered, but it did not do what was asked. */
export class ApiError extends Error {
  readonly status: number;
  readonly body: { error?: string; left?: number; until?: string };
  constructor(status: number, body: ApiError['body']) {
    super(`The server answered ${status}`);
    this.status = status;
    this.body = body;
  }
}
/** There is no connection to the server at the moment. */
export class OfflineError extends Error {}

const TOO_LONG = 20_000;

export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: object | Uint8Array<ArrayBuffer>): Promise<T> {
  const bytes = body instanceof Uint8Array;
  const init: RequestInit = { method, signal: AbortSignal.timeout(TOO_LONG) };
  if (body) Object.assign(init, { body: bytes ? body : JSON.stringify(body), headers: { 'Content-Type': bytes ? 'application/octet-stream' : 'application/json' } });
  let answer: Response;
  try {
    answer = await fetch(`/api/${path}`, init);
  } catch (error) {
    throw new OfflineError('No answer', { cause: error });
  }
  // A tunnel or a proxy without a server behind it answers with a page of its own.
  if (!answer.headers.get('content-type')?.includes('json')) throw new OfflineError(`No course server, only ${answer.status}`);
  const read: unknown = await answer.json();
  if (!answer.ok) throw new ApiError(answer.status, read as ApiError['body']);
  return read as T;
}
