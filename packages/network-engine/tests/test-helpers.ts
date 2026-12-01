import { expect } from "vitest";

import type { EngineError } from "../src/core/errors";
import type { Result } from "../src/core/result";

export function valueOf<T>(result: Result<T, EngineError>): T {
  if (!result.ok) {
    throw new Error(`${result.error.code}: ${result.error.message}`);
  }
  return result.value;
}

export function errorOf<T>(result: Result<T, EngineError>): EngineError {
  expect(result.ok).toBe(false);
  if (result.ok) {
    throw new Error("Expected a failed result.");
  }
  return result.error;
}
