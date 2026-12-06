export interface SystemConfigData {
  key: string;
  value: string;
  description: string;
  isPublic: boolean;
  updatedAt: Date;
}

export interface SystemConfigPageParams {
  includePrivate?: boolean;
  search?: string;
  sortBy?: string;
  sortDir?: string;
  skip: number;
  take: number;
}

export abstract class ISystemConfigRepository {
  abstract findByKey(key: string): Promise<string | null>;
  abstract findAll(includePrivate?: boolean): Promise<SystemConfigData[]>;
  abstract upsert(
    key: string,
    value: string,
    description: string,
    isPublic: boolean,
  ): Promise<void>;
  findPage?(
    params: SystemConfigPageParams,
  ): Promise<{ items: SystemConfigData[]; total: number }>;
}
