import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { mkdir, writeFile } from "fs/promises";
import { dirname, join } from "path";
import { randomUUID } from "crypto";
import { UPLOAD_DIR } from "./upload-dir";

const STORAGE_PREFIX = "s3:";

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly s3?: S3Client;
  private readonly bucket: string;

  constructor(private readonly configService: ConfigService) {
    this.bucket =
      this.configService.get<string>("S3_BUCKET") || "replypilot-uploads";

    const endpoint = this.configService.get<string>("AWS_ENDPOINT_URL_S3");
    const accessKeyId = this.configService.get<string>("AWS_ACCESS_KEY_ID");
    const secretAccessKey = this.configService.get<string>(
      "AWS_SECRET_ACCESS_KEY",
    );

    if (endpoint && accessKeyId && secretAccessKey) {
      this.s3 = new S3Client({
        endpoint,
        region: this.configService.get<string>("AWS_REGION") || "us-east-2",
        credentials: { accessKeyId, secretAccessKey },
        forcePathStyle: true,
      });
      this.logger.log(`Object storage enabled (bucket: ${this.bucket})`);
    } else {
      this.logger.warn(
        "Object storage not configured — falling back to local disk uploads",
      );
    }
  }

  get isRemote(): boolean {
    return !!this.s3;
  }

  /**
   * Stores a file and returns a storage reference:
   * - remote: "s3:<bucket>/<key>"
   * - local:  "/uploads/<filename>"
   */
  async put(
    businessId: string,
    originalName: string,
    body: Buffer,
    contentType: string,
  ): Promise<string> {
    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const key = `${businessId}/${Date.now()}-${randomUUID()}-${safeName}`;

    if (this.s3) {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
        }),
      );
      return `${STORAGE_PREFIX}${this.bucket}/${key}`;
    }

    const filename = key.split("/").pop() as string;
    const dest = join(UPLOAD_DIR, filename);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, body);
    return `/uploads/${filename}`;
  }

  /**
   * Resolves a stored reference to a fetchable URL.
   * Remote refs become short-lived presigned GET URLs.
   */
  async resolveUrl(stored: string, expiresInSeconds = 3600): Promise<string> {
    if (stored.startsWith("http://") || stored.startsWith("https://")) {
      return stored;
    }

    if (stored.startsWith(STORAGE_PREFIX) && this.s3) {
      const withoutPrefix = stored.slice(STORAGE_PREFIX.length);
      const slash = withoutPrefix.indexOf("/");
      const bucket = withoutPrefix.slice(0, slash);
      const key = withoutPrefix.slice(slash + 1);
      return getSignedUrl(
        this.s3,
        new GetObjectCommand({ Bucket: bucket, Key: key }),
        { expiresIn: expiresInSeconds },
      );
    }

    // Local upload path — prefix with public API URL for external consumers
    if (stored.startsWith("/uploads/")) {
      const base =
        this.configService.get<string>("PUBLIC_API_URL") ||
        this.configService.get<string>("API_PUBLIC_URL") ||
        `http://localhost:${this.configService.get<string>("PORT") || 3002}`;
      return `${base}${stored}`;
    }

    return stored;
  }
}
