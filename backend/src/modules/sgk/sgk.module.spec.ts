import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { ISgkTrackingRepository } from '../../application/ports/sgk-tracking.repository.port';
import { ListSgkRecordsUseCase } from '../../application/use-cases/sgk/list-sgk-records.use-case';
import { SgkModule } from './sgk.module';

describe('SgkModule application wiring', () => {
  it('constructs the SGK list query from its existing repository port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SgkModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (repository: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === ListSgkRecordsUseCase);

    expect(binding?.inject).toEqual([ISgkTrackingRepository]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(ListSgkRecordsUseCase);
  });
});
