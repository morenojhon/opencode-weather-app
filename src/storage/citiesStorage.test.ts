import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addCity, findCity, removeCity, setDefaultCity } from "./citiesStorage.ts";
import { emptyConfig, loadConfig } from "./configFile.ts";
import type { City } from "../types/City.ts";

const ottawa: City = {
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};
const madrid: City = { name: "Madrid", latitude: 40.4168, longitude: -3.7038 };

let directory: string;
let configPath: string;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "weather-cli-"));
  configPath = join(directory, "config.json");
});

afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("addCity", () => {
  test("appends a new city and persists it", async () => {
    const config = await addCity(ottawa, configPath);

    expect(config.cities).toEqual([ottawa]);
    expect((await loadConfig(configPath)).cities).toEqual([ottawa]);
  });

  test("replaces a city with the same name instead of duplicating it", async () => {
    await addCity(ottawa, configPath);
    const updated = await addCity({ ...ottawa, latitude: -1 }, configPath);

    expect(updated.cities).toHaveLength(1);
    expect(updated.cities[0]?.latitude).toBe(-1);
  });
});

describe("removeCity", () => {
  test("removes a city ignoring case", async () => {
    await addCity(ottawa, configPath);
    const config = await removeCity("ottawa", configPath);

    expect(config.cities).toEqual([]);
  });

  test("clears the default when the removed city was the default", async () => {
    await addCity(ottawa, configPath);
    await setDefaultCity("Ottawa", configPath);
    const config = await removeCity("Ottawa", configPath);

    expect(config.defaultCity).toBeNull();
  });
});

describe("setDefaultCity", () => {
  test("stores the canonical name of a saved city", async () => {
    await addCity(madrid, configPath);
    const config = await setDefaultCity("madrid", configPath);

    expect(config.defaultCity).toBe("Madrid");
    expect((await loadConfig(configPath)).defaultCity).toBe("Madrid");
  });

  test("throws when the city is not saved", async () => {
    await expect(setDefaultCity("Madrid", configPath)).rejects.toThrow(/no está guardada/);
  });
});

describe("findCity", () => {
  test("matches names case-insensitively", () => {
    expect(findCity({ ...emptyConfig(), cities: [ottawa] }, "  OTTAWA  ")).toEqual(ottawa);
    expect(findCity({ ...emptyConfig(), cities: [ottawa] }, "Madrid")).toBeUndefined();
  });
});
