export interface FetchStub {
  fetcher: typeof fetch;
  urls: string[];
  inits: (RequestInit | undefined)[];
}

/** Builds an injectable fetch that always answers with the same JSON payload. */
export function stubFetch(payload: unknown, status = 200): FetchStub {
  const urls: string[] = [];
  const inits: (RequestInit | undefined)[] = [];
  const fetcher = (async (input: string | URL | Request, init?: RequestInit) => {
    urls.push(String(input));
    inits.push(init);
    return new Response(JSON.stringify(payload), { status });
  }) as unknown as typeof fetch;
  return { fetcher, urls, inits };
}

/** Builds an injectable fetch that rejects with an `Error` of the given name. */
export function stubFetchError(name = "Error", message = "fetch failed"): typeof fetch {
  return (async () => {
    const error = new Error(message);
    error.name = name;
    throw error;
  }) as unknown as typeof fetch;
}
