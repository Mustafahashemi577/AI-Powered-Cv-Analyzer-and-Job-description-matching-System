import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'minio';
import type { Readable } from 'node:stream';

const SIGNED_URL_EXPIRES_SECONDS = 5 * 60;

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly client: Client;
  readonly profilesBucket: string;
  readonly cvsBucket: string;

  constructor(config: ConfigService) {
    this.client = new Client({
      endPoint: config.getOrThrow<string>('MINIO_ENDPOINT'),
      port: Number(config.getOrThrow<string>('MINIO_PORT')),
      useSSL: config.get<string>('MINIO_USE_SSL') === 'true',
      accessKey: config.getOrThrow<string>('MINIO_ACCESS_KEY'),
      secretKey: config.getOrThrow<string>('MINIO_SECRET_KEY'),
      region: 'us-east-1',
    });

    this.profilesBucket = config.getOrThrow<string>('MINIO_BUCKET_PROFILES');
    this.cvsBucket = config.getOrThrow<string>('MINIO_BUCKET_CVS');
  }

  async onModuleInit() {
    for (const bucket of [this.profilesBucket, this.cvsBucket]) {
      const exists = await this.client.bucketExists(bucket);
      if (!exists) await this.client.makeBucket(bucket);
    }
  }

  async upload(
    bucket: string,
    objectName: string,
    data: Buffer,
    contentType: string,
  ) {
    await this.client.putObject(bucket, objectName, data, data.length, {
      'Content-Type': contentType,
    });
  }

  getSignedUrl(
    bucket: string,
    objectName: string,
    downloadName?: string,
  ): Promise<string> {
    let headers: Record<string, string> | undefined;

    if (downloadName) {
      const encodedName = encodeURIComponent(downloadName).replace(
        /['()*]/g,
        (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
      );
      headers = {
        'response-content-disposition': `attachment; filename*=UTF-8''${encodedName}`,
      };
    }

    return this.client.presignedGetObject(
      bucket,
      objectName,
      SIGNED_URL_EXPIRES_SECONDS,
      headers,
    );
  }

  getFile(bucket: string, objectName: string): Promise<Readable> {
    return this.client.getObject(bucket, objectName);
  }

  async delete(bucket: string, objectName: string) {
    await this.client.removeObject(bucket, objectName);
  }
}
