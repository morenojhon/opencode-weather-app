import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import type { City } from "../types/City.ts";
import type { Config } from "../types/Config.ts";
import { sameName } from "../utils/strings.ts";

export const DEFAULT_CONFIG_PATH = join(homedir(), ".weather-cli", "config.json");

const RENAME_ATTEMPTS = 5;
const RENAME_RETRY_DELAY_MS = 25;

export function getConfigPath(): string {
  return DEFAULT_CONFIG_PATH;
}

export function emptyConfig(): Config {
  return { unit: "c", defaultCity: null, cities: [] };
}

export async function loadConfig(path: string = DEFAULT_CONFIG_PATH): Promise<Config> {
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch {
    return emptyConfig();
  }

  try {
    return normalizeConfig(JSON.parse(raw));
  } catch {
    return emptyConfig();
  }
}

export async function saveConfig(config: Config, path: string = DEFAULT_CONFIG_PATH): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const temporaryPath = `${path}.${process.pid}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
  await renameWithRetry(temporaryPath, path);
}

export interface RenameRetryOptions {
  /** Overridable for tests. */
  renameFile?: typeof rename;
  /** Overridable for tests. */
  delayMs?: number;
}

// On Windows an antivirus or the indexer can hold the freshly written file for
// a few milliseconds, so replacing an existing config fails with EPERM/EBUSY.
// Retry a bounded number of times before surfacing the error.
export async function renameWithRetry(
  from: string,
  to: string,
  options: RenameRetryOptions = {},
): Promise<void> {
  const renameFile = options.renameFile ?? rename;
  const delayMs = options.delayMs ?? RENAME_RETRY_DELAY_MS;

  for (let attempt = 1; ; attempt++) {
    try {
      await renameFile(from, to);
      return;
    } catch (error) {
      if (attempt >= RENAME_ATTEMPTS || !isTransientRenameError(error)) {
        throw error;
      }
      await delay(delayMs);
    }
  }
}

function isTransientRenameError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return code === "EPERM" || code === "EBUSY" || code === "EACCES";
}

function normalizeConfig(value: unknown): Config {
  const config = emptyConfig();
  if (!isRecord(value)) {
    return config;
  }

  if (value.unit === "c" || value.unit === "f") {
    config.unit = value.unit;
  }
  if (typeof value.defaultCity === "string" && value.defaultCity.trim() !== "") {
    config.defaultCity = value.defaultCity.trim();
  }
  if (Array.isArray(value.cities)) {
    config.cities = value.cities.flatMap((item) => {
      const city = normalizeCity(item);
      return city ? [city] : [];
    });
  }
  if (config.defaultCity && !config.cities.some((city) => sameName(city.name, config.defaultCity))) {
    config.defaultCity = null;
  }
  return config;
}

function normalizeCity(value: unknown): City | null {
  if (!isRecord(value)) {
    return null;
  }
  if (typeof value.name !== "string" || value.name.trim() === "") {
    return null;
  }
  if (typeof value.latitude !== "number" || typeof value.longitude !== "number") {
    return null;
  }
  const city: City = {
    name: value.name.trim(),
    latitude: value.latitude,
    longitude: value.longitude,
  };
  if (typeof value.country === "string" && value.country.trim() !== "") {
    city.country = value.country.trim();
  }
  return city;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
