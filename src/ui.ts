import { createInterface } from "node:readline/promises";
import { cyan, red, yellow } from "./colors.ts";
import type { City, Config, Unit, Weather } from "./types.ts";

const WIDTH = 40;
const BORDER = "═".repeat(WIDTH);

export interface Prompter {
  ask(message: string): Promise<string | null>;
  close(): void;
}

export function createPrompter(): Prompter {
  // Bun's readline/promises stalls after the first question on piped stdin,
  // so non-interactive input is consumed up front instead.
  if (!process.stdin.isTTY) {
    let lines: Promise<string[]> | undefined;
    return {
      async ask(message) {
        process.stdout.write(message);
        lines ??= readPipedLines();
        const line = (await lines).shift();
        return line === undefined ? null : line;
      },
      close() {},
    };
  }

  const readline = createInterface({ input: process.stdin, output: process.stdout });
  return {
    async ask(message) {
      try {
        return await readline.question(message);
      } catch {
        return null;
      }
    },
    close() {
      readline.close();
    },
  };
}

async function readPipedLines(): Promise<string[]> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const lines = Buffer.concat(chunks).toString("utf8").split(/\r?\n/);
  if (lines.at(-1) === "") {
    lines.pop();
  }
  return lines;
}

export function unitLabel(unit: Unit): string {
  return unit === "c" ? "°C" : "°F";
}

export function formatTemperature(temperature: number, unit: Unit): string {
  return `${temperature.toFixed(1)} ${unitLabel(unit)}`;
}

export function renderCityLabel(city: City): string {
  return city.country ? `${city.name} (${city.country})` : city.name;
}

export function renderMenu(config: Config): string {
  return [
    BORDER,
    center("WEATHER CLI"),
    BORDER,
    "  1. Clima de ciudad default",
    `  2. Clima de todas las ciudades (${config.cities.length})`,
    "  3. Buscar y agregar ciudad",
    "  4. Eliminar ciudad",
    "  5. Establecer ciudad default",
    `  8. Ajustes (${unitLabel(config.unit)})`,
    "  9. Salir",
    BORDER,
  ]
    .map((line) => cyan(line))
    .join("\n");
}

export function renderSettingsMenu(currentUnit: Unit): string {
  return [
    "  Ajustes de unidad",
    `  Unidad actual: ${unitLabel(currentUnit)}`,
    "  1. Celsius (°C)",
    "  2. Fahrenheit (°F)",
  ]
    .map((line) => cyan(line))
    .join("\n");
}

export function renderCityList(cities: City[], defaultCity: string | null): string {
  return cities
    .map((city, index) => {
      const marker = sameName(city.name, defaultCity) ? " *" : "";
      return `  ${index + 1}. ${city.name}${marker}`;
    })
    .join("\n");
}

export function renderWeatherCard(city: City, weather: Weather, unit: Unit): string {
  return `${renderCityLabel(city)}: ${yellow(formatTemperature(weather.temperature, unit))}`;
}

export async function askIndex(
  prompter: Prompter,
  message: string,
  max: number,
): Promise<number | null> {
  const answer = (await prompter.ask(cyan(message)))?.trim();
  if (!answer) {
    return null;
  }
  const value = Number.parseInt(answer, 10);
  if (!Number.isInteger(value) || value < 1 || value > max) {
    console.log(red("  Opción inválida."));
    return null;
  }
  return value - 1;
}

function center(text: string): string {
  const padding = Math.max(0, Math.floor((WIDTH - text.length) / 2));
  return `${" ".repeat(padding)}${text}`;
}

function sameName(left: string, right: string | null): boolean {
  if (!right) {
    return false;
  }
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}
