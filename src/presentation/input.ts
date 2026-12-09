import { createInterface } from "node:readline/promises";
import { cyan, red } from "../utils/colors.ts";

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
