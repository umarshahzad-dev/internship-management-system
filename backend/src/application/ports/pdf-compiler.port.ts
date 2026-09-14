export abstract class IPdfCompiler {
  abstract compile(templateName: string, data: Record<string, unknown>): Promise<Buffer>;
}
