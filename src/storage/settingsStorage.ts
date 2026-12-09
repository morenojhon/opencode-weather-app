import type { Config, Unit } from "../types/Config.ts";
import { DEFAULT_CONFIG_PATH, loadConfig, saveConfig } from "./configFile.ts";

export async function setUnit(unit: Unit, path: string = DEFAULT_CONFIG_PATH): Promise<Config> {
  const config = await loadConfig(path);
  config.unit = unit;
  await saveConfig(config, path);
  return config;
}
