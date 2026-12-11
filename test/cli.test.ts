import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { saveConfig } from "../src/storage/configFile.ts";
import type { Config } from "../src/types/Config.ts";
import { configWith, madrid, ottawa } from "./helpers/fixtures.ts";
import { createTempEnvironment } from "./helpers/temp.ts";
import type { TempEnvironment } from "./helpers/temp.ts";

const PROJECT_ROOT = join(import.meta.dir, "..");

interface CliResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

let env: TempEnvironment;

beforeEach(async () => {
  env = await createTempEnvironment();
});

afterEach(async () => {
  await env.cleanup();
});

async function runCli(answers: string[]): Promise<CliResult> {
  const input = answers.map((answer) => `${answer}\n`).join("");
  const proc = Bun.spawn([process.execPath, "src/index.ts"], {
    cwd: PROJECT_ROOT,
    env: { ...process.env, HOME: env.home, USERPROFILE: env.home, NO_COLOR: "1" },
    stdin: new TextEncoder().encode(input),
    stdout: "pipe",
    stderr: "pipe",
  });

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);

  return { stdout, stderr, exitCode };
}

async function readStoredConfig(): Promise<Config> {
  return JSON.parse(await readFile(env.homeConfigPath, "utf8")) as Config;
}

describe("CLI", () => {
  test("renders the menu and exits cleanly with piped input", async () => {
    const result = await runCli(["9"]);

    expect(result.stderr).toBe("");
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("WEATHER CLI");
    expect(result.stdout).toContain("6. Pronóstico 7 días (default)");
    expect(result.stdout).toContain("9. Salir");
    expect(result.stdout).toContain("Selecciona una opción:");
  });

  test("exits cleanly when stdin ends", async () => {
    const result = await runCli([]);

    expect(result.stderr).toBe("");
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("WEATHER CLI");
  });

  test("does not create a config file just by opening the menu", async () => {
    await runCli(["9"]);

    expect(existsSync(env.homeConfigPath)).toBe(false);
  });

  test("reports an invalid menu option and keeps running", async () => {
    const result = await runCli(["99", "9"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("Opción inválida.");
  });

  test("shows the config warnings while there are no cities", async () => {
    const result = await runCli(["1", "2", "4", "5", "6", "7", "9"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("No tienes una ciudad default. Usa la opción 5");
    expect(result.stdout).toContain("No tienes ciudades guardadas. Usa la opción 3");
  });

  test("persists the unit chosen in the settings menu", async () => {
    const first = await runCli(["8", "2", "9"]);

    expect(first.exitCode).toBe(0);
    expect(first.stdout).toContain("Unidad establecida en °F.");
    expect(await readStoredConfig()).toEqual({ unit: "f", defaultCity: null, cities: [] });

    const second = await runCli(["9"]);

    expect(second.stdout).toContain("8. Ajustes (°F)");
  });

  test("removes the selected city from the stored config", async () => {
    await saveConfig(
      configWith({ cities: [ottawa, madrid], defaultCity: "Ottawa" }),
      env.homeConfigPath,
    );

    const result = await runCli(["4", "2", "9"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("Ciudad eliminada: Madrid.");
    expect(await readStoredConfig()).toEqual({
      unit: "c",
      defaultCity: "Ottawa",
      cities: [ottawa],
    });
  });

  test("sets the selected city as default in the stored config", async () => {
    await saveConfig(configWith({ cities: [ottawa, madrid] }), env.homeConfigPath);

    const result = await runCli(["5", "2", "9"]);

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("Ciudad default: Madrid.");
    expect(await readStoredConfig()).toEqual({
      unit: "c",
      defaultCity: "Madrid",
      cities: [ottawa, madrid],
    });
  });

  test("shows the number of saved cities in the menu", async () => {
    await saveConfig(configWith({ cities: [ottawa, madrid] }), env.homeConfigPath);

    const result = await runCli(["9"]);

    expect(result.stdout).toContain("2. Clima de todas las ciudades (2)");
  });
});
