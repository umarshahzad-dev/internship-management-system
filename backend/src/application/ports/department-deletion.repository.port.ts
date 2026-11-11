export abstract class IDepartmentDeletionRepository {
  abstract departmentExists(id: string): Promise<boolean>;
  abstract countUsers(id: string): Promise<number>;
  abstract countInternships(id: string): Promise<number>;
  abstract delete(id: string): Promise<void>;
}
