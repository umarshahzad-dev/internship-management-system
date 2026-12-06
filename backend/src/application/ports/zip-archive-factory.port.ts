export interface ZipArchiveWriter {
  readonly stream: NodeJS.ReadableStream;
  append(content: Buffer | string, entryName: string): void;
  finalize(): void;
}

export abstract class IZipArchiveFactory {
  abstract create(compressionLevel: number): ZipArchiveWriter;
}

export type ZipArchiveFactoryPort = IZipArchiveFactory;
