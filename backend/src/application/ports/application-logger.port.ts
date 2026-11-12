export abstract class IApplicationLogger {
  abstract log(context: string, message: string): void;
}
