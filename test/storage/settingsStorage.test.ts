import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { addCity, setDefaultCity } from "../../src/storage/citiesStorage.ts";
import { loadConfig } from "../../src/storage/configFile.ts";
import { setUnit } from "../../src/storage/settingsStorage.ts";
import { madrid } from "../helpers/fixtures.ts";
import { createTempEnvironment } from "../helpers/temp.ts";
import type { TempEnvironment } from "../helpers/temp.ts";

let env: TempEnvironment;

beforeEach(async () => {
  env = await createTempEnvironment();
});

afterEach(async () => {
  await env.cleanup();
});

describe("setUnit", () => {
  test("persists the unit without touching the cities", async () => {
    await addCity(madrid, env.configPath);
    await setUnit("f", env.configPath);

    const config = await loadConfig(env.configPath);
    expect(config.unit).toBe("f");
    expect(config.cities).toEqual([madrid]);
  });

  test("persists Celsius as well", async () => {
    await setUnit("f", env.configPath);
    const config = await setUnit("c", env.configPath);

    expect(config.unit).toBe("c");
    expect((await loadConfig(env.configPath)).unit).toBe("c");
  });

  test("keeps the default city untouched", async () => {
    await addCity(madrid, env.configPath);
    await setDefaultCity("Madrid", env.configPath);
    await setUnit("f", env.configPath);

    const config = await loadConfig(env.configPath);
    expect(config.defaultCity).toBe("Madrid");
    expect(config.unit).toBe("f");
  });

  test("creates the config file when it does not exist", async () => {
    const config = await setUnit("f", env.configPath);

    expect(config).toEqual({ unit: "f", defaultCity: null, cities: [] });
    expect((await loadConfig(env.configPath)).unit).toBe("f");
  });
});
