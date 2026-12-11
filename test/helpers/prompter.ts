import type { Prompter } from "../../src/presentation/input.ts";

export interface FakePrompter extends Prompter {
  readonly messages: string[];
}

/**
 * Queues answers for `ask`. Once the queue is empty it returns `null`, which is
 * how the real prompter signals end of input.
 */
export function createFakePrompter(answers: (string | null)[]): FakePrompter {
  const messages: string[] = [];
  const queue = [...answers];
  return {
    messages,
    async ask(message) {
      messages.push(message);
      if (queue.length === 0) {
        return null;
      }
      return queue.shift() ?? null;
    },
    close() {},
  };
}
