export abstract class IQrCodeGenerator {
  abstract generateBase64(url: string): Promise<string>;
}
