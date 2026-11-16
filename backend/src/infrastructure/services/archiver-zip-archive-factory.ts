import { Injectable } from '@nestjs/common';
import archiver from 'archiver';

import type { ZipArchiveFactoryPort, ZipArchiveWriter } from '../../application/ports/zip-archive-factory.port';

@Injectable()
export class ArchiverZipArchiveFactory implements ZipArchiveFactoryPort {
  create(compressionLevel: number): ZipArchiveWriter {
    const archive = archiver('zip', { zlib: { level: compressionLevel } });

    return {
      stream: archive,
      append: (content, entryName) => archive.append(content, { name: entryName }),
      finalize: () => {
        void archive.finalize();
      },
    };
  }
}
