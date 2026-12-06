import { Injectable } from '@nestjs/common';
import * as Papa from 'papaparse';
import {
  IUserImportCsvParser,
  UserImportCsvRow,
} from '../../application/ports/user-import-csv-parser.port';

@Injectable()
export class PapaParseUserImportCsvParser extends IUserImportCsvParser {
  parse(csvContent: string): UserImportCsvRow[] {
    return Papa.parse<UserImportCsvRow>(csvContent, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim().toLowerCase(),
    }).data;
  }
}
