import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { GetStudentFileUseCase } from '../../application/use-cases/student-file/get-student-file.use-case';
import { STUDENT_FILE_READER } from '../../application/ports/student-file-reader.port';
import { StudentFileModule } from './student-file.module';

describe('StudentFileModule application wiring', () => {
  it('constructs the framework-independent use case from the reader port', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, StudentFileModule) as Array<{
      provide?: unknown;
      inject?: unknown[];
      useFactory?: (reader: unknown) => unknown;
    }>;
    const binding = providers.find((provider) => provider.provide === GetStudentFileUseCase);

    expect(binding?.inject).toEqual([STUDENT_FILE_READER]);
    expect(binding?.useFactory?.({})).toBeInstanceOf(GetStudentFileUseCase);
  });
});
