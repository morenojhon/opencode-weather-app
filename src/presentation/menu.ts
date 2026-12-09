import type { Config, Unit } from "../types/Config.ts";
import type { MenuOption } from "../types/MenuOption.ts";
import { cyan } from "../utils/colors.ts";
import { WIDTH } from "../utils/constants.ts";
import { unitLabel } from "../utils/format.ts";

const BORDER = "═".repeat(WIDTH);
const MENU_OPTIONS: ReadonlySet<string> = new Set(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);

export function parseMenuOption(value: string): MenuOption | null {
  return MENU_OPTIONS.has(value) ? (value as MenuOption) : null;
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
    "  6. Pronóstico 7 días (default)",
    "  7. Pronóstico 7 días (elegir ciudad)",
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

function center(text: string): string {
  const padding = Math.max(0, Math.floor((WIDTH - text.length) / 2));
  return `${" ".repeat(padding)}${text}`;
}
