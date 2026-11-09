import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'minio';
import type { Readable } from 'node:stream';

// A signed link stops working after 5 minutes
const SIGNED_URL_EXPIRES_SECONDS = 5 * 60;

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
      // Fixed region: signing a link needs no call to MinIO
      region: 'us-east-1',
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

  // A temporary link to a private file.
  // Anyone who has the link can open the file for 5 minutes.
  // With downloadName, the browser saves the file under that name instead of opening it.
  getSignedUrl(
    bucket: string,
    objectName: string,
    downloadName?: string,
  ): Promise<string> {
    let headers: Record<string, string> | undefined;

    if (downloadName) {
      // Safe way to write any file name (spaces, accents, apostrophes) in a header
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

  // Read a file back as a stream
  getFile(bucket: string, objectName: string): Promise<Readable> {
    return this.client.getObject(bucket, objectName);
  }

  // Remove a file
  async delete(bucket: string, objectName: string) {
    await this.client.removeObject(bucket, objectName);
  }
}
