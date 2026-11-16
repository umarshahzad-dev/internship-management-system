export const ZIP_ARCHIVE_FACTORY = Symbol('ZIP_ARCHIVE_FACTORY');

export interface ZipArchiveWriter {
  readonly stream: NodeJS.ReadableStream;
  append(content: Buffer | string, entryName: string): void;
  finalize(): void;
}

export interface ZipArchiveFactoryPort {
  create(compressionLevel: number): ZipArchiveWriter;
}
