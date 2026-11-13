import { MODULE_METADATA } from '@nestjs/common/constants';
import type { Provider } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { GetStudentFileUseCase } from '../../application/use-cases/student-file/get-student-file.use-case';
import { STUDENT_FILE_READER } from '../../application/ports/student-file-reader.port';
import { StudentFileModule } from './student-file.module';

describe('StudentFileModule application wiring', () => {
  it('resolves the framework-independent use case through Nest DI from the reader port', async () => {
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      StudentFileModule,
    ) as Provider[];
    const binding = providers.find(
      (provider) =>
        typeof provider === 'object' &&
        provider !== null &&
        'provide' in provider &&
        provider.provide === GetStudentFileUseCase,
    );

    expect(binding).toBeDefined();
    expect(binding).toHaveProperty('inject', [STUDENT_FILE_READER]);

    const testingModule = await Test.createTestingModule({
      providers: [
        { provide: STUDENT_FILE_READER, useValue: {} },
        binding as Provider,
      ],
    }).compile();

    expect(testingModule.get(GetStudentFileUseCase)).toBeInstanceOf(
      GetStudentFileUseCase,
    );

    await testingModule.close();
  });
});
