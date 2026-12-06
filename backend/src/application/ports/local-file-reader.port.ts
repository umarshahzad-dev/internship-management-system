export abstract class ILocalFileReader {
  abstract read(filePath: string): Promise<Buffer>;
}
