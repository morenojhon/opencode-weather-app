import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  addCity,
  emptyConfig,
  findCity,
  loadConfig,
  removeCity,
  saveConfig,
  setDefaultCity,
  setUnit,
} from "./store.ts";
import type { City } from "./types.ts";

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

describe("loadConfig", () => {
  test("returns an empty config when the file does not exist", async () => {
    expect(await loadConfig(configPath)).toEqual(emptyConfig());
  });

  test("round-trips a saved config", async () => {
    const config = { unit: "f" as const, defaultCity: "Ottawa", cities: [ottawa] };
    await saveConfig(config, configPath);

    expect(await loadConfig(configPath)).toEqual(config);
  });

  test("falls back to an empty config on corrupt JSON without deleting the file", async () => {
    await writeFile(configPath, "not json", "utf8");

    expect(await loadConfig(configPath)).toEqual(emptyConfig());
    expect(await readFile(configPath, "utf8")).toBe("not json");
  });

  test("drops invalid cities and dangling defaults while normalizing", async () => {
    await writeFile(
      configPath,
      JSON.stringify({
        unit: "kelvin",
        defaultCity: "Nowhere",
        cities: [{ name: "Sin coordenadas" }, ottawa, { name: "", latitude: 1, longitude: 2 }],
      }),
      "utf8",
    );

    const config = await loadConfig(configPath);
    expect(config.unit).toBe("c");
    expect(config.defaultCity).toBeNull();
    expect(config.cities).toEqual([ottawa]);
  });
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

describe("setUnit", () => {
  test("persists the unit without touching the cities", async () => {
    await addCity(madrid, configPath);
    await setUnit("f", configPath);

    const config = await loadConfig(configPath);
    expect(config.unit).toBe("f");
    expect(config.cities).toEqual([madrid]);
  });
});

describe("findCity", () => {
  test("matches names case-insensitively", () => {
    expect(findCity({ ...emptyConfig(), cities: [ottawa] }, "  OTTAWA  ")).toEqual(ottawa);
    expect(findCity({ ...emptyConfig(), cities: [ottawa] }, "Madrid")).toBeUndefined();
  });
});
