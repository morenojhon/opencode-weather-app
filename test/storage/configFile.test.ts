import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  DEFAULT_CONFIG_PATH,
  emptyConfig,
  getConfigPath,
  loadConfig,
  renameWithRetry,
  saveConfig,
} from "../../src/storage/configFile.ts";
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

describe("loadConfig", () => {
  test("returns an empty config when the file does not exist", async () => {
    expect(await loadConfig(env.configPath)).toEqual(emptyConfig());
  });

  test("round-trips a saved config", async () => {
    const config = { unit: "f" as const, defaultCity: "Ottawa", cities: [ottawa] };
    await saveConfig(config, env.configPath);

    expect(await loadConfig(env.configPath)).toEqual(config);
  });

  test("falls back to an empty config on corrupt JSON without deleting the file", async () => {
    await writeFile(env.configPath, "not json", "utf8");

    expect(await loadConfig(env.configPath)).toEqual(emptyConfig());
    expect(await readFile(env.configPath, "utf8")).toBe("not json");
  });

  test("falls back to an empty config when the JSON is not an object", async () => {
    for (const raw of ["null", "[]", '"text"', "42"]) {
      await writeFile(env.configPath, raw, "utf8");

      expect(await loadConfig(env.configPath)).toEqual(emptyConfig());
    }
  });

  test("drops invalid cities and dangling defaults while normalizing", async () => {
    await writeFile(
      env.configPath,
      JSON.stringify({
        unit: "kelvin",
        defaultCity: "Nowhere",
        cities: [{ name: "Sin coordenadas" }, ottawa, { name: "", latitude: 1, longitude: 2 }],
      }),
      "utf8",
    );

    const config = await loadConfig(env.configPath);
    expect(config.unit).toBe("c");
    expect(config.defaultCity).toBeNull();
    expect(config.cities).toEqual([ottawa]);
  });

  test("drops cities with the wrong types and trims the valid ones", async () => {
    await writeFile(
      env.configPath,
      JSON.stringify({
        cities: [
          null,
          "Ottawa",
          {},
          { name: "", latitude: 1, longitude: 2 },
          { name: "Sin longitud", latitude: 1 },
          { name: "Sin latitud", longitude: 2 },
          { name: "Coordenadas de texto", latitude: "1", longitude: 2 },
          { name: "  Madrid  ", latitude: 40.4168, longitude: -3.7038, country: "  España  " },
        ],
      }),
      "utf8",
    );

    const config = await loadConfig(env.configPath);
    expect(config.cities).toEqual([{ ...madrid, country: "España" }]);
  });

  test("keeps a default city that matches ignoring case and trims it", async () => {
    await writeFile(
      env.configPath,
      JSON.stringify({ defaultCity: "  ottawa ", cities: [ottawa] }),
      "utf8",
    );

    expect((await loadConfig(env.configPath)).defaultCity).toBe("ottawa");
  });

  test("clears a default that is not among the saved cities", async () => {
    await writeFile(
      env.configPath,
      JSON.stringify({ defaultCity: "Madrid", cities: [ottawa] }),
      "utf8",
    );

    expect((await loadConfig(env.configPath)).defaultCity).toBeNull();
  });

  test("ignores a non-string default", async () => {
    await writeFile(
      env.configPath,
      JSON.stringify({ defaultCity: 42, cities: [ottawa] }),
      "utf8",
    );

    expect((await loadConfig(env.configPath)).defaultCity).toBeNull();
  });
});

describe("saveConfig", () => {
  test("creates missing directories and leaves no temporary file behind", async () => {
    await saveConfig(emptyConfig(), env.configPath);

    const entries = await readdir(env.root);
    expect(entries).toContain("config.json");
    expect(entries.some((name) => name.endsWith(".tmp"))).toBe(false);
    expect(JSON.parse(await readFile(env.configPath, "utf8"))).toEqual(emptyConfig());
  });

  test("creates nested directories for a custom config path", async () => {
    const nestedPath = join(env.root, "one", "two", "config.json");
    await saveConfig(emptyConfig(), nestedPath);

    expect(await loadConfig(nestedPath)).toEqual(emptyConfig());
  });

  test("overwrites an existing config", async () => {
    await saveConfig({ unit: "f", defaultCity: null, cities: [ottawa] }, env.configPath);
    await saveConfig({ unit: "c", defaultCity: "Madrid", cities: [madrid] }, env.configPath);

    expect(await loadConfig(env.configPath)).toEqual({
      unit: "c",
      defaultCity: "Madrid",
      cities: [madrid],
    });
  });
});

function renameError(code: string): Error & { code: string } {
  const error = new Error(`rename failed: ${code}`) as Error & { code: string };
  error.code = code;
  return error;
}

describe("renameWithRetry", () => {
  test("retries transient Windows lock errors", async () => {
    let attempts = 0;

    await renameWithRetry("from", "to", {
      delayMs: 1,
      renameFile: async () => {
        attempts += 1;
        if (attempts < 3) {
          throw renameError("EPERM");
        }
      },
    });

    expect(attempts).toBe(3);
  });

  test("gives up after five attempts", async () => {
    let attempts = 0;

    await expect(
      renameWithRetry("from", "to", {
        delayMs: 1,
        renameFile: async () => {
          attempts += 1;
          throw renameError("EBUSY");
        },
      }),
    ).rejects.toThrow("rename failed: EBUSY");
    expect(attempts).toBe(5);
  });

  test("does not retry other errors", async () => {
    let attempts = 0;

    await expect(
      renameWithRetry("from", "to", {
        delayMs: 1,
        renameFile: async () => {
          attempts += 1;
          throw renameError("ENOENT");
        },
      }),
    ).rejects.toThrow("rename failed: ENOENT");
    expect(attempts).toBe(1);
  });
});

describe("config path", () => {
  test("defaults to ~/.weather-cli/config.json", () => {
    const expected = join(homedir(), ".weather-cli", "config.json");

    expect(DEFAULT_CONFIG_PATH).toBe(expected);
    expect(getConfigPath()).toBe(expected);
  });
});

describe("emptyConfig", () => {
  test("returns a fresh config on each call", () => {
    const first = emptyConfig();
    first.cities.push(ottawa);

    expect(emptyConfig()).toEqual({ unit: "c", defaultCity: null, cities: [] });
  });
});
