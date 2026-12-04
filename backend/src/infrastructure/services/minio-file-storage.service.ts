import { Injectable, OnModuleInit, Optional } from '@nestjs/common';
import * as http from 'node:http';
import * as https from 'node:https';
import * as Minio from 'minio';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IFileStorage } from '../../application/ports/file-storage.port';
import { DomainException } from '../../common/exceptions/domain.exception';
import { NestApplicationLogger } from './nest-application-logger.service';

const DEFAULT_MINIO_TIMEOUT_MS = 10_000;

@Injectable()
export class MinioFileStorageService extends IFileStorage implements OnModuleInit {
  private readonly logger: IApplicationLogger;
  private readonly client: Minio.Client;
  private readonly bucketName = process.env.MINIO_BUCKET || 'imas-storage';
  private readonly requestTimeoutMs: number;

  constructor(@Optional() logger?: IApplicationLogger) {
    super();
    this.logger = logger ?? new NestApplicationLogger();
    const accessKey = process.env.MINIO_ACCESS_KEY?.trim();
    const secretKey = process.env.MINIO_SECRET_KEY?.trim();
    if (!accessKey || !secretKey) {
      throw new Error(
        'MINIO_ACCESS_KEY and MINIO_SECRET_KEY must be set when using MinIO storage',
      );
    }

    const parsedTimeout = Number(process.env.MINIO_TIMEOUT_MS);
    this.requestTimeoutMs =
      Number.isFinite(parsedTimeout) && parsedTimeout > 0
        ? Math.floor(parsedTimeout)
        : DEFAULT_MINIO_TIMEOUT_MS;

    const useSSL = process.env.MINIO_USE_SSL === 'true';
    const transportAgent = useSSL
      ? new https.Agent({ keepAlive: true, timeout: this.requestTimeoutMs })
      : new http.Agent({ keepAlive: true, timeout: this.requestTimeoutMs });

    this.client = new Minio.Client({
      endPoint: process.env.MINIO_ENDPOINT || 'minio',
      port: Number(process.env.MINIO_PORT) || 9000,
      useSSL,
      accessKey,
      secretKey,
      transportAgent,
    });
  }

  private async withTimeout<T>(promise: Promise<T>, operation: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => {
            reject(
              new Error(
                `MinIO ${operation} timed out after ${this.requestTimeoutMs}ms`,
              ),
            );
          }, this.requestTimeoutMs);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async onModuleInit(): Promise<void> {
    try {
      const exists = await this.withTimeout(
        this.client.bucketExists(this.bucketName),
        'bucketExists',
      );
      if (!exists) {
        await this.withTimeout(
          this.client.makeBucket(this.bucketName, 'us-east-1'),
          'makeBucket',
        );
        this.logger.log(MinioFileStorageService.name, 'Initialized storage bucket');
      }
    } catch (err) {
      this.logger.warn(MinioFileStorageService.name, 'MinIO bucket initialization check failed', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async save(file: Buffer, directory: string, filename: string): Promise<string> {
    const objectName = directory ? `${directory}/${filename}`.replace(/^\/+/, '') : filename;
    await this.withTimeout(
      this.client.putObject(this.bucketName, objectName, file),
      'putObject',
    );
    this.logger.log(MinioFileStorageService.name, 'Saved object to MinIO storage', {
      directory,
    });
    return objectName;
  }

  async get(filePath: string): Promise<Buffer> {
    const cleanPath = filePath.replace(/^\/+/, '');
    try {
      const stream = await this.withTimeout(
        this.client.getObject(this.bucketName, cleanPath),
        'getObject',
      );
      const chunks: Buffer[] = [];
      return await this.withTimeout(
        new Promise<Buffer>((resolve, reject) => {
          stream.on('data', (chunk) => chunks.push(chunk));
          stream.on('end', () => resolve(Buffer.concat(chunks)));
          stream.on('error', reject);
        }),
        'readObjectStream',
      );
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      if (code === 'NoSuchKey' || code === 'NotFound') {
        throw new DomainException('NOT_FOUND', 'File not found in storage');
      }
      this.logger.error(
        MinioFileStorageService.name,
        'Failed to read object from MinIO storage',
        err,
      );
      throw err;
    }
  }

  async delete(filePath: string): Promise<void> {
    const cleanPath = filePath.replace(/^\/+/, '');
    try {
      await this.withTimeout(
        this.client.removeObject(this.bucketName, cleanPath),
        'removeObject',
      );
    } catch (err) {
      this.logger.warn(MinioFileStorageService.name, 'Failed to delete object from MinIO storage', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  override async checkHealth(): Promise<void> {
    const exists = await this.withTimeout(
      this.client.bucketExists(this.bucketName),
      'checkHealth',
    );
    if (!exists) {
      throw new Error('Configured storage bucket is unavailable');
    }
  }
}
