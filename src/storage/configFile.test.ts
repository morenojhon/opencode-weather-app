import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { emptyConfig, loadConfig, saveConfig } from "./configFile.ts";
import type { City } from "../types/City.ts";

const ottawa: City = {
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
};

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
