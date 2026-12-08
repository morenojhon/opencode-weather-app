import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import type { City, Config, Unit } from "./types.ts";

const DEFAULT_CONFIG_PATH = join(homedir(), ".weather-cli", "config.json");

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
  await rename(temporaryPath, path);
}

export function findCity(config: Config, name: string): City | undefined {
  return config.cities.find((city) => sameName(city.name, name));
}

export async function addCity(city: City, path: string = DEFAULT_CONFIG_PATH): Promise<Config> {
  const config = await loadConfig(path);
  const alreadySaved = config.cities.some((saved) => sameName(saved.name, city.name));
  config.cities = alreadySaved
    ? config.cities.map((saved) => (sameName(saved.name, city.name) ? city : saved))
    : [...config.cities, city];
  await saveConfig(config, path);
  return config;
}

export async function removeCity(name: string, path: string = DEFAULT_CONFIG_PATH): Promise<Config> {
  const config = await loadConfig(path);
  config.cities = config.cities.filter((city) => !sameName(city.name, name));
  if (config.defaultCity && sameName(config.defaultCity, name)) {
    config.defaultCity = null;
  }
  await saveConfig(config, path);
  return config;
}

export async function setDefaultCity(name: string, path: string = DEFAULT_CONFIG_PATH): Promise<Config> {
  const config = await loadConfig(path);
  const city = findCity(config, name);
  if (!city) {
    throw new Error(`La ciudad "${name}" no está guardada.`);
  }
  config.defaultCity = city.name;
  await saveConfig(config, path);
  return config;
}

export async function setUnit(unit: Unit, path: string = DEFAULT_CONFIG_PATH): Promise<Config> {
  const config = await loadConfig(path);
  config.unit = unit;
  await saveConfig(config, path);
  return config;
}

export function sameName(left: string, right: string | null | undefined): boolean {
  if (!right) {
    return false;
  }
  return left.trim().toLowerCase() === right.trim().toLowerCase();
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
  if (config.defaultCity && !findCity(config, config.defaultCity)) {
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
