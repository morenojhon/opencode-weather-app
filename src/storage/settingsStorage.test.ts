import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addCity } from "./citiesStorage.ts";
import { loadConfig } from "./configFile.ts";
import { setUnit } from "./settingsStorage.ts";
import type { City } from "../types/City.ts";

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

describe("setUnit", () => {
  test("persists the unit without touching the cities", async () => {
    await addCity(madrid, configPath);
    await setUnit("f", configPath);

    const config = await loadConfig(configPath);
    expect(config.unit).toBe("f");
    expect(config.cities).toEqual([madrid]);
  });
});
