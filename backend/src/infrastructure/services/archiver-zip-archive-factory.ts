import { Injectable } from '@nestjs/common';
import archiver from 'archiver';

import {
  IZipArchiveFactory,
  type ZipArchiveWriter,
} from '../../application/ports/zip-archive-factory.port';

@Injectable()
export class ArchiverZipArchiveFactory extends IZipArchiveFactory {
  create(compressionLevel: number): ZipArchiveWriter {
    const archive = archiver('zip', { zlib: { level: compressionLevel } });

    return {
      stream: archive,
      append: (content, entryName) => archive.append(content, { name: entryName }),
      finalize: () => {
        void archive.finalize().catch((error: unknown) => {
          archive.emit(
            'error',
            error instanceof Error ? error : new Error(String(error)),
          );
        });
      },
    };
  }
}
