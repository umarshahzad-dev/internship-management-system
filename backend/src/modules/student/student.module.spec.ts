import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { StudentModule } from './student.module';

describe('StudentModule application wiring', () => {
  it('constructs the working-days calculator without framework metadata', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, StudentModule) as Array<{
      provide?: unknown;
      useFactory?: () => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === WorkingDaysCalculator);

    expect(binding?.useFactory?.()).toBeInstanceOf(WorkingDaysCalculator);
  });
});
