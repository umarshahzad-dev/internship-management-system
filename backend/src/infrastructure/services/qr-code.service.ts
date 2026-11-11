import { Injectable } from '@nestjs/common';
import * as QRCode from 'qrcode';
import { IQrCodeGenerator } from '../../application/ports/qr-code-generator.port';

@Injectable()
export class QrCodeService extends IQrCodeGenerator {
  /**
   * Generates a QR code PNG as a raw Base64 string (no data:image/png;base64, prefix)
   * suitable for Typst #image.decode(base64.decode(data.qrCodeBase64)).
   * The payload must ONLY be a URL, never JSON or PII.
   */
  async generateBase64(url: string): Promise<string> {
    if (!url || typeof url !== 'string') {
      throw new Error('QR_URL_REQUIRED');
    }
    const buffer = await QRCode.toBuffer(url, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 256,
    });
    return buffer.toString('base64');
  }
}
