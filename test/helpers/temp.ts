import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export interface TempEnvironment {
  /** Scratch directory for this test. */
  root: string;
  /** Config path for direct storage calls. */
  configPath: string;
  /** Fake home directory handed to spawned CLI processes. */
  home: string;
  /** Config path as the CLI computes it from `home`. */
  homeConfigPath: string;
  cleanup(): Promise<void>;
}

export async function createTempEnvironment(): Promise<TempEnvironment> {
  const root = await mkdtemp(join(tmpdir(), "weather-cli-"));
  const home = join(root, "home");
  await mkdir(home, { recursive: true });
  return {
    root,
    configPath: join(root, "config.json"),
    home,
    homeConfigPath: join(home, ".weather-cli", "config.json"),
    cleanup() {
      return rm(root, { recursive: true, force: true });
    },
  };
}
