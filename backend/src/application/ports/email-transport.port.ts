export abstract class IEmailTransport {
  abstract sendRaw(to: string, subject: string, body: string): Promise<void>;
}
