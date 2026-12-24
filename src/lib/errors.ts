/** Prefers the cause: Drizzle's own message includes the bound values (readings, tokens), which must not be logged. */
export function errorMessage(e: unknown): string {
  if (!(e instanceof Error)) return String(e);
  return e.cause instanceof Error ? e.cause.message : e.message;
}
