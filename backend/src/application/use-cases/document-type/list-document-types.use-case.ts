import { IDocumentTypeRepository } from '../../ports/document-type.repository.port';
import { DocumentType } from '../../../domain/entities/document-type.entity';
import { DocumentSource } from '../../../domain/enums/document-source.enum';
import {
  paginate,
  PaginatedResult,
  parsePaginationParams,
} from '../../../common/pagination/paginate';

export interface DocumentTypeListItem {
  id: string;
  departmentId: string;
  name: string;
  description: string | null;
  isRequired: boolean;
  source: DocumentSource;
  allowedFileTypes: string[];
  maxFileSize: number;
  templatePath: string | null;
}

export class ListDocumentTypesUseCase {
  constructor(
    private readonly documentTypeRepository: IDocumentTypeRepository,
  ) {}

  private mapItem(dt: DocumentType): DocumentTypeListItem {
    return {
      id: dt.id,
      departmentId: dt.departmentId,
      name: dt.name,
      description: dt.description,
      isRequired: dt.isRequired,
      source: dt.source,
      allowedFileTypes: dt.allowedFileTypes,
      maxFileSize: dt.maxFileSize,
      templatePath: dt.templatePath,
    };
  }

  async execute(departmentId?: string): Promise<DocumentTypeListItem[]> {
    const documentTypes = departmentId
      ? await this.documentTypeRepository.findByDepartment(departmentId)
      : await this.documentTypeRepository.findAll();
    return documentTypes.map((dt) => this.mapItem(dt));
  }

  async executePaginated(
    departmentId?: string,
    pageInput?: string,
    pageSizeInput?: string,
  ): Promise<PaginatedResult<DocumentTypeListItem>> {
    const { page, pageSize, skip, take } = parsePaginationParams(
      pageInput,
      pageSizeInput,
    );

    if (this.documentTypeRepository.findPage) {
      const result = await this.documentTypeRepository.findPage({
        departmentId,
        skip,
        take,
      });
      return {
        items: result.items.map((dt) => this.mapItem(dt)),
        total: result.total,
        page,
        pageSize,
      };
    }

    return paginate(await this.execute(departmentId), pageInput, pageSizeInput);
  }
}
