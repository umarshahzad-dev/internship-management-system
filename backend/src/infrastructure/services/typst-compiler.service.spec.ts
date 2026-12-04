import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { execFileMock } = vi.hoisted(() => ({
  execFileMock: vi.fn(),
}));

vi.mock('child_process', () => ({
  execFile: execFileMock,
}));

import { TypstCompilerService } from './typst-compiler.service';

const PNG_BASE64 = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]).toString('base64');
const JPEG_BASE64 = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]).toString('base64');

describe('TypstCompilerService', () => {
  beforeEach(() => {
    execFileMock.mockReset();
  });

  it('rejects unknown or traversal template names before creating temp files or spawning typst', async () => {
    const service = new TypstCompilerService();

    await expect(service.compile('../secret.typ', {})).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(service.compile('basvuru_formu.typ; rm -rf /', {})).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(execFileMock).not.toHaveBeenCalled();
  });

  it('compiles in an isolated tmpdir, detects PNG/JPEG from magic bytes, and cleans up', async () => {
    const observedWorkDirs: string[] = [];
    const expectedPdf = Buffer.from('%PDF-1.4\ncompiled-pdf');

    execFileMock.mockImplementation(
      (
        _file: string,
        _args: string[],
        options: { cwd: string },
        callback: (err: Error | null, res?: { stdout: string; stderr: string }) => void,
      ) => {
        void (async () => {
          const workDir = options.cwd;
          observedWorkDirs.push(workDir);
          const writtenData = JSON.parse(
            await fs.readFile(path.join(workDir, 'data.json'), 'utf-8'),
          ) as Record<string, unknown>;
          expect(writtenData.photoFile).toBe('photo.png');
          await fs.access(path.join(workDir, 'photo.png'));
          await fs.access(path.join(workDir, 'basvuru_formu.typ'));
          await fs.writeFile(path.join(workDir, 'output.pdf'), expectedPdf);
          callback(null, { stdout: '', stderr: '' });
        })().catch((err) => callback(err instanceof Error ? err : new Error(String(err))));
      },
    );

    const payload: Record<string, unknown> = {
      // Misleading JPEG prefix over real PNG magic bytes; byte signature must win.
      photoBase64: `data:image/jpeg;base64,${PNG_BASE64}`,
    };
    const service = new TypstCompilerService();
    const result = await service.compile('basvuru_formu.typ', payload);

    expect(result).toEqual(expectedPdf);
    expect(payload.photoFile).toBeUndefined();
    expect(observedWorkDirs).toHaveLength(1);
    const workDir = observedWorkDirs[0];
    expect(workDir.startsWith(os.tmpdir())).toBe(true);
    expect(execFileMock).toHaveBeenCalledWith(
      'typst',
      [
        'compile',
        '--root',
        workDir,
        'basvuru_formu.typ',
        'output.pdf',
        '--input',
        'data_file=data.json',
      ],
      {
        cwd: workDir,
        timeout: 30_000,
        maxBuffer: 10 * 1024 * 1024,
      },
      expect.any(Function),
    );
    await expect(fs.stat(workDir)).rejects.toThrow();
  });

  it('maps subprocess timeouts to 504 COMPILATION_TIMEOUT and supports concurrent isolated compilations', async () => {
    let timedOutDir = '';
    execFileMock.mockImplementationOnce(
      (
        _file: string,
        _args: string[],
        options: { cwd: string },
        callback: (err: Error | null) => void,
      ) => {
        timedOutDir = options.cwd;
        callback(Object.assign(new Error('Command timed out'), { killed: true, signal: 'SIGTERM' }));
      },
    );

    const service = new TypstCompilerService();
    await expect(service.compile('basvuru_formu.typ', {})).rejects.toMatchObject({
      code: 'COMPILATION_TIMEOUT',
    });
    await expect(fs.stat(timedOutDir)).rejects.toThrow();

    const concurrentDirs: string[] = [];
    execFileMock.mockImplementation(
      (
        _file: string,
        args: string[],
        options: { cwd: string },
        callback: (err: Error | null, res?: { stdout: string; stderr: string }) => void,
      ) => {
        setTimeout(() => {
          void (async () => {
            concurrentDirs.push(options.cwd);
            await fs.writeFile(path.join(options.cwd, 'output.pdf'), Buffer.from(`%PDF-${args[3]}`));
            callback(null, { stdout: '', stderr: '' });
          })().catch((err) => callback(err instanceof Error ? err : new Error(String(err))));
        }, 15);
      },
    );

    const [pdfA, pdfB] = await Promise.all([
      service.compile('basvuru_formu.typ', {}),
      service.compile('sicil_fisi.typ', {}),
    ]);
    expect(pdfA).toEqual(Buffer.from('%PDF-basvuru_formu.typ'));
    expect(pdfB).toEqual(Buffer.from('%PDF-sicil_fisi.typ'));
    expect(concurrentDirs).toHaveLength(2);
    expect(concurrentDirs[0]).not.toBe(concurrentDirs[1]);
    await expect(fs.stat(concurrentDirs[0])).rejects.toThrow();
    await expect(fs.stat(concurrentDirs[1])).rejects.toThrow();
  });

  it('writes jpg for JPEG magic bytes, ignores spoofed photo bytes, and cleans up on failure', async () => {
    const observedFiles: string[] = [];
    const observedWorkDirs: string[] = [];

    execFileMock.mockImplementationOnce(
      (
        _file: string,
        _args: string[],
        options: { cwd: string },
        callback: (err: Error | null, res?: { stdout: string; stderr: string }) => void,
      ) => {
        void (async () => {
          const workDir = options.cwd;
          observedWorkDirs.push(workDir);
          observedFiles.push(...(await fs.readdir(workDir)));
          await fs.writeFile(path.join(workDir, 'output.pdf'), Buffer.from('%PDF-1.4\nok'));
          callback(null, { stdout: '', stderr: '' });
        })().catch((err) => callback(err instanceof Error ? err : new Error(String(err))));
      },
    );

    const service = new TypstCompilerService();
    await service.compile('sicil_fisi.typ', { photoBase64: JPEG_BASE64 });
    expect(observedFiles).toContain('photo.jpg');
    await expect(fs.stat(observedWorkDirs[0])).rejects.toThrow();

    let failedWorkDir = '';
    execFileMock.mockImplementationOnce(
      (
        _file: string,
        _args: string[],
        options: { cwd: string },
        callback: (err: Error | null) => void,
      ) => {
        void (async () => {
          failedWorkDir = options.cwd;
          const entries = await fs.readdir(failedWorkDir);
          expect(entries.some((name) => name.startsWith('photo.'))).toBe(false);
          callback(new Error('typst exit 1'));
        })().catch((err) => callback(err instanceof Error ? err : new Error(String(err))));
      },
    );

    await expect(
      service.compile('staj_defteri.typ', {
        photoBase64: Buffer.from('not-an-image').toString('base64'),
      }),
    ).rejects.toMatchObject({ code: 'COMPILATION_ERROR' });
    await expect(fs.stat(failedWorkDir)).rejects.toThrow();
  });
});
