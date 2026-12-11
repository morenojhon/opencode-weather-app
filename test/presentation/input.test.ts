import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { askIndex } from "../../src/presentation/input.ts";
import { captureConsole } from "../helpers/console.ts";
import type { CapturedConsole } from "../helpers/console.ts";
import { createFakePrompter } from "../helpers/prompter.ts";

const ORIGINAL_FORCE_COLOR = process.env.FORCE_COLOR;
const ORIGINAL_NO_COLOR = process.env.NO_COLOR;

let output: CapturedConsole;

beforeEach(() => {
  delete process.env.FORCE_COLOR;
  process.env.NO_COLOR = "1";
  output = captureConsole();
});

afterEach(() => {
  output.restore();
  if (ORIGINAL_FORCE_COLOR === undefined) {
    delete process.env.FORCE_COLOR;
  } else {
    process.env.FORCE_COLOR = ORIGINAL_FORCE_COLOR;
  }
  if (ORIGINAL_NO_COLOR === undefined) {
    delete process.env.NO_COLOR;
  } else {
    process.env.NO_COLOR = ORIGINAL_NO_COLOR;
  }
});

describe("askIndex", () => {
  test("returns a zero-based index and asks with the given message", async () => {
    const prompter = createFakePrompter(["2"]);

    const index = await askIndex(prompter, "  Número de ciudad: ", 3);

    expect(index).toBe(1);
    expect(prompter.messages).toEqual(["  Número de ciudad: "]);
    expect(output.lines).toEqual([]);
  });

  test("trims the answer and accepts the last index", async () => {
    const prompter = createFakePrompter([" 3 "]);

    expect(await askIndex(prompter, "  Número: ", 3)).toBe(2);
  });

  test("returns null for an empty answer or end of input", async () => {
    expect(await askIndex(createFakePrompter([""]), "  Número: ", 3)).toBeNull();
    expect(await askIndex(createFakePrompter(["   "]), "  Número: ", 3)).toBeNull();
    expect(await askIndex(createFakePrompter([null]), "  Número: ", 3)).toBeNull();
    expect(output.lines).toEqual([]);
  });

  test("rejects non-numeric and out-of-range answers", async () => {
    for (const answer of ["abc", "0", "4", "-1", "99"]) {
      const prompter = createFakePrompter([answer]);

      expect(await askIndex(prompter, "  Número: ", 3)).toBeNull();
    }
    expect(output.lines).toEqual([
      "  Opción inválida.",
      "  Opción inválida.",
      "  Opción inválida.",
      "  Opción inválida.",
      "  Opción inválida.",
    ]);
  });
});
