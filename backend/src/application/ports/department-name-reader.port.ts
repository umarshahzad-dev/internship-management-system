export interface DepartmentName {
  name: string;
}

export abstract class IDepartmentNameReader {
  abstract findNameById(id: string): Promise<DepartmentName | null>;
}
