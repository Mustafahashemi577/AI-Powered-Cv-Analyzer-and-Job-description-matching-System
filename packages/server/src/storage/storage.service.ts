import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'minio';
import type { Readable } from 'node:stream';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly client: Client;

  // Bucket names, so other files don't need to read the .env themselves
  readonly profilesBucket: string;
  readonly cvsBucket: string;

  constructor(config: ConfigService) {
    this.client = new Client({
      endPoint: config.getOrThrow<string>('MINIO_ENDPOINT'),
      port: Number(config.getOrThrow<string>('MINIO_PORT')),
      useSSL: config.get<string>('MINIO_USE_SSL') === 'true',
      accessKey: config.getOrThrow<string>('MINIO_ACCESS_KEY'),
      secretKey: config.getOrThrow<string>('MINIO_SECRET_KEY'),
    });

    this.profilesBucket = config.getOrThrow<string>('MINIO_BUCKET_PROFILES');
    this.cvsBucket = config.getOrThrow<string>('MINIO_BUCKET_CVS');
  }

  // Runs once when the server starts: create the buckets if they are missing
  async onModuleInit() {
    for (const bucket of [this.profilesBucket, this.cvsBucket]) {
      const exists = await this.client.bucketExists(bucket);
      if (!exists) await this.client.makeBucket(bucket);
    }
  }

  // Save a file (for example the profile picture)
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

  // Read a file back as a stream
  getFile(bucket: string, objectName: string): Promise<Readable> {
    return this.client.getObject(bucket, objectName);
  }

  // Remove a file
  async delete(bucket: string, objectName: string) {
    await this.client.removeObject(bucket, objectName);
  }
}
