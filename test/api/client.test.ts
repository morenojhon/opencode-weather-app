import { describe, expect, test } from "bun:test";
import { isRecord, requestJson } from "../../src/api/client.ts";
import { stubFetch, stubFetchError } from "../helpers/http.ts";

describe("requestJson", () => {
  test("returns the parsed JSON body", async () => {
    const { fetcher, urls } = stubFetch({ current: { temperature_2m: 12.5 } });

    const data = await requestJson("https://example.test/weather", { fetch: fetcher });

    expect(data).toEqual({ current: { temperature_2m: 12.5 } });
    expect(urls).toEqual(["https://example.test/weather"]);
  });

  test("passes an abort signal to fetch", async () => {
    const { fetcher, inits } = stubFetch({});

    await requestJson("https://example.test/weather", { fetch: fetcher, timeoutMs: 50 });

    expect(inits[0]?.signal).toBeInstanceOf(AbortSignal);
  });

  test("reports the HTTP status when the response is not ok", async () => {
    const { fetcher } = stubFetch({}, 500);

    await expect(requestJson("https://example.test/weather", { fetch: fetcher })).rejects.toThrow(
      /estado 500/,
    );
  });

  test("maps timeouts to a friendly message", async () => {
    const fetcher = stubFetchError("TimeoutError", "The operation timed out");

    await expect(requestJson("https://example.test/weather", { fetch: fetcher })).rejects.toThrow(
      /tardó demasiado/,
    );
  });

  test("maps network failures to a friendly message", async () => {
    const fetcher = stubFetchError("TypeError", "fetch failed");

    await expect(requestJson("https://example.test/weather", { fetch: fetcher })).rejects.toThrow(
      /No se pudo conectar/,
    );
  });

  test("maps non-Error failures to a friendly message", async () => {
    const fetcher = (async () => {
      throw "boom";
    }) as unknown as typeof fetch;

    await expect(requestJson("https://example.test/weather", { fetch: fetcher })).rejects.toThrow(
      /No se pudo conectar/,
    );
  });
});

describe("isRecord", () => {
  test("accepts plain objects", () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord({ city: "Ottawa" })).toBe(true);
  });

  test("rejects null and primitives", () => {
    expect(isRecord(null)).toBe(false);
    expect(isRecord(undefined)).toBe(false);
    expect(isRecord("Ottawa")).toBe(false);
    expect(isRecord(12)).toBe(false);
    expect(isRecord(true)).toBe(false);
  });
});
