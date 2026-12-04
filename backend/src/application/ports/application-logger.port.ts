export abstract class IApplicationLogger {
  abstract log(
    context: string,
    message: string,
    meta?: Record<string, unknown>,
  ): void;
  abstract warn(
    context: string,
    message: string,
    meta?: Record<string, unknown>,
  ): void;
  abstract error(
    context: string,
    message: string,
    trace?: unknown,
    meta?: Record<string, unknown>,
  ): void;
}
