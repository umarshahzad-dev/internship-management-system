export abstract class IApplicationLogger {
  abstract log(context: string, message: string): void;
  abstract warn(context: string, message: string): void;
  abstract error(context: string, message: string, trace?: unknown): void;
}
