import { expect, test } from "bun:test";
import { join } from "node:path";

test("renders the menu and exits cleanly with piped input", async () => {
  const proc = Bun.spawn(["bun", "src/index.ts"], {
    cwd: join(import.meta.dir, ".."),
    stdin: new TextEncoder().encode("9\n"),
    stdout: "pipe",
    stderr: "pipe",
  });

  const [output, errorOutput, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);

  expect(errorOutput).toBe("");
  expect(exitCode).toBe(0);
  expect(output).toContain("WEATHER CLI");
  expect(output).toContain("6. Pronóstico 7 días (default)");
  expect(output).toContain("9. Salir");
});
