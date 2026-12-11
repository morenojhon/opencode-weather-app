import { spyOn } from "bun:test";

export interface CapturedConsole {
  readonly lines: string[];
  restore(): void;
}

/** Captures `console.log` output so action tests can assert on rendered text. */
export function captureConsole(): CapturedConsole {
  const lines: string[] = [];
  const spy = spyOn(console, "log").mockImplementation((...args: unknown[]) => {
    lines.push(args.map((value) => String(value)).join(" "));
  });
  return {
    lines,
    restore() {
      spy.mockRestore();
    },
  };
}
