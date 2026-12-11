import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { addCity, findCity, removeCity, setDefaultCity } from "../../src/storage/citiesStorage.ts";
import { emptyConfig, loadConfig } from "../../src/storage/configFile.ts";
import { madrid, ottawa } from "../helpers/fixtures.ts";
import { createTempEnvironment } from "../helpers/temp.ts";
import type { TempEnvironment } from "../helpers/temp.ts";

let env: TempEnvironment;

beforeEach(async () => {
  env = await createTempEnvironment();
});

afterEach(async () => {
  await env.cleanup();
});

describe("addCity", () => {
  test("appends a new city and persists it", async () => {
    const config = await addCity(ottawa, env.configPath);

    expect(config.cities).toEqual([ottawa]);
    expect((await loadConfig(env.configPath)).cities).toEqual([ottawa]);
  });

  test("replaces a city with the same name instead of duplicating it", async () => {
    await addCity(ottawa, env.configPath);
    const updated = await addCity({ ...ottawa, latitude: -1 }, env.configPath);

    expect(updated.cities).toHaveLength(1);
    expect(updated.cities[0]?.latitude).toBe(-1);
  });

  test("keeps the unit and default city untouched", async () => {
    await addCity(ottawa, env.configPath);
    await setDefaultCity("Ottawa", env.configPath);
    const updated = await addCity(madrid, env.configPath);

    expect(updated.unit).toBe("c");
    expect(updated.defaultCity).toBe("Ottawa");
    expect(updated.cities).toEqual([ottawa, madrid]);
  });
});

describe("removeCity", () => {
  test("removes a city ignoring case", async () => {
    await addCity(ottawa, env.configPath);
    const config = await removeCity("ottawa", env.configPath);

    expect(config.cities).toEqual([]);
  });

  test("clears the default when the removed city was the default", async () => {
    await addCity(ottawa, env.configPath);
    await setDefaultCity("Ottawa", env.configPath);
    const config = await removeCity("Ottawa", env.configPath);

    expect(config.defaultCity).toBeNull();
  });

  test("keeps another default when a different city is removed", async () => {
    await addCity(ottawa, env.configPath);
    await addCity(madrid, env.configPath);
    await setDefaultCity("Ottawa", env.configPath);
    const config = await removeCity("Madrid", env.configPath);

    expect(config.defaultCity).toBe("Ottawa");
    expect((await loadConfig(env.configPath)).cities).toEqual([ottawa]);
  });

  test("does nothing for an unknown city", async () => {
    await addCity(ottawa, env.configPath);
    const config = await removeCity("Atlantis", env.configPath);

    expect(config.cities).toEqual([ottawa]);
  });
});

describe("setDefaultCity", () => {
  test("stores the canonical name of a saved city", async () => {
    await addCity(madrid, env.configPath);
    const config = await setDefaultCity("madrid", env.configPath);

    expect(config.defaultCity).toBe("Madrid");
    expect((await loadConfig(env.configPath)).defaultCity).toBe("Madrid");
  });

  test("throws when the city is not saved", async () => {
    await expect(setDefaultCity("Madrid", env.configPath)).rejects.toThrow(/no está guardada/);
  });

  test("mentions the requested name in the error", async () => {
    await expect(setDefaultCity("Atlantis", env.configPath)).rejects.toThrow(/Atlantis/);
  });
});

describe("findCity", () => {
  test("matches names case-insensitively", () => {
    expect(findCity({ ...emptyConfig(), cities: [ottawa] }, "  OTTAWA  ")).toEqual(ottawa);
    expect(findCity({ ...emptyConfig(), cities: [ottawa] }, "Madrid")).toBeUndefined();
  });

  test("returns undefined for an empty config or blank name", () => {
    expect(findCity(emptyConfig(), "Ottawa")).toBeUndefined();
    expect(findCity({ ...emptyConfig(), cities: [ottawa] }, "")).toBeUndefined();
    expect(findCity({ ...emptyConfig(), cities: [ottawa] }, "   ")).toBeUndefined();
  });
});
