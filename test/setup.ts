// Tests must not depend on the terminal they run in. Bun exposes the real
// stdout, so `bun test` on a TTY would enable colors and break the plain-text
// assertions. Pin plain output; tests that exercise colors opt in explicitly
// with FORCE_COLOR.
process.env.NO_COLOR = "1";
delete process.env.FORCE_COLOR;
