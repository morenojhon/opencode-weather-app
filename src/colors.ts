const ESC = "\x1b[";
const RESET = `${ESC}0m`;

export type Color = "cyan" | "yellow" | "green" | "red";

const CODES: Record<Color, string> = {
  cyan: "36",
  yellow: "33",
  green: "32",
  red: "31",
};

// Colors are opt-out for pipes, CI and test runs, so plain output stays
// parseable. FORCE_COLOR overrides the TTY check when needed.
export function colorEnabled(): boolean {
  const force = process.env.FORCE_COLOR;
  if (force !== undefined) {
    return force !== "0" && force !== "false";
  }
  if (process.env.NO_COLOR !== undefined && process.env.NO_COLOR !== "") {
    return false;
  }
  if (process.env.TERM === "dumb") {
    return false;
  }
  return process.stdout.isTTY === true;
}

export function paint(color: Color, text: string, enabled: boolean = colorEnabled()): string {
  return enabled ? `${ESC}${CODES[color]}m${text}${RESET}` : text;
}

export function cyan(text: string, enabled?: boolean): string {
  return paint("cyan", text, enabled);
}

export function yellow(text: string, enabled?: boolean): string {
  return paint("yellow", text, enabled);
}

export function green(text: string, enabled?: boolean): string {
  return paint("green", text, enabled);
}

export function red(text: string, enabled?: boolean): string {
  return paint("red", text, enabled);
}
