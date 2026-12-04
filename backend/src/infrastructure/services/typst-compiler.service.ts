import { Injectable, Logger } from '@nestjs/common';
import { IPdfCompiler } from '../../application/ports/pdf-compiler.port';
import { execFile } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { DomainException } from '../../common/exceptions/domain.exception';

const execFileAsync = promisify(execFile);
const TYPST_COMPILE_TIMEOUT_MS = 30_000;
const TYPST_MAX_BUFFER_BYTES = 10 * 1024 * 1024;

const ALLOWED_TEMPLATES = new Set([
  'basvuru_formu.typ',
  'zorunlu_staj_belgesi.typ',
  'sicil_fisi.typ',
  'staj_defteri.typ',
]);

function detectPhotoExtension(buffer: Buffer): 'png' | 'jpg' | null {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'jpg';
  }
  return null;
}

@Injectable()
export class TypstCompilerService implements IPdfCompiler {
  private readonly logger = new Logger(TypstCompilerService.name);

  async compile(templateName: string, data: Record<string, unknown>): Promise<Buffer> {
    if (!ALLOWED_TEMPLATES.has(templateName)) {
      throw new DomainException('VALIDATION_ERROR', 'Invalid PDF template name');
    }

    const cwdTemplatesDir = path.join(process.cwd(), 'templates');
    const templatesDir = await fs
      .access(cwdTemplatesDir)
      .then(() => cwdTemplatesDir)
      .catch(() => path.resolve(__dirname, '../../../templates'));
    const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'imas-typst-'));
    const dataPath = path.join(workDir, 'data.json');
    const pdfPath = path.join(workDir, 'output.pdf');

    try {
      await fs.cp(templatesDir, workDir, { recursive: true });

      const compileData: Record<string, unknown> = { ...data };
      if (compileData.photoBase64 && typeof compileData.photoBase64 === 'string') {
        const base64Data = compileData.photoBase64.replace(
          /^data:image\/(png|jpe?g);base64,/i,
          '',
        );
        const photoBuffer = Buffer.from(base64Data, 'base64');
        const ext = detectPhotoExtension(photoBuffer);
        if (ext) {
          const photoFile = `photo.${ext}`;
          await fs.writeFile(path.join(workDir, photoFile), photoBuffer);
          compileData.photoFile = photoFile;
        }
      }

      await fs.writeFile(dataPath, JSON.stringify(compileData), 'utf-8');

      const { stderr } = await execFileAsync(
        'typst',
        [
          'compile',
          '--root',
          workDir,
          templateName,
          'output.pdf',
          '--input',
          'data_file=data.json',
        ],
        {
          cwd: workDir,
          timeout: TYPST_COMPILE_TIMEOUT_MS,
          maxBuffer: TYPST_MAX_BUFFER_BYTES,
        },
      );

      if (stderr) {
        this.logger.warn(`Typst compilation warnings: ${stderr}`);
      }

      return await fs.readFile(pdfPath);
    } catch (error) {
      if (error instanceof DomainException) {
        throw error;
      }
      const err = error as { killed?: boolean; signal?: string; code?: string } | null;
      if (err?.killed || err?.signal === 'SIGTERM' || err?.code === 'ETIMEDOUT') {
        this.logger.error('Typst compilation timed out', error);
        throw new DomainException(
          'COMPILATION_TIMEOUT',
          'PDF generation timed out',
        );
      }
      this.logger.error('Typst compilation failed', error);
      throw new DomainException(
        'COMPILATION_ERROR',
        'Failed to generate PDF document. Template may be missing or invalid.',
      );
    } finally {
      await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
