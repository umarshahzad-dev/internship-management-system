import { Injectable } from '@nestjs/common';
import * as fs from 'fs/promises';
import { ILocalFileReader } from '../../application/ports/local-file-reader.port';

@Injectable()
export class NodeLocalFileReader extends ILocalFileReader {
  read(filePath: string): Promise<Buffer> {
    return fs.readFile(filePath);
  }
}
