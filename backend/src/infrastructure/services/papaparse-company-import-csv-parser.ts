import { Injectable } from '@nestjs/common';
import * as Papa from 'papaparse';
import {
  CompanyImportCsvRow,
  ICompanyImportCsvParser,
} from '../../application/ports/company-import-csv-parser.port';

@Injectable()
export class PapaParseCompanyImportCsvParser implements ICompanyImportCsvParser {
  parse(csvContent: string): CompanyImportCsvRow[] {
    return Papa.parse<CompanyImportCsvRow>(csvContent, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim().toLowerCase(),
    }).data;
  }
}
