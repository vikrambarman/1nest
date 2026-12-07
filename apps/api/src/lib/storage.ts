import { mkdir, writeFile } from "fs/promises";
import path from "path";

export interface StoredFile {
  url: string;
  storagePath: string;
}

export interface StorageProvider {
  saveJobPhoto: (input: {
    buffer: Buffer;
    extension: string;
    jobId: string;
  }) => Promise<StoredFile>;
}

class LocalStorageProvider implements StorageProvider {
  async saveJobPhoto(input: {
    buffer: Buffer;
    extension: string;
    jobId: string;
  }): Promise<StoredFile> {
    const directory = path.join(
      process.cwd(),
      "public",
      "uploads",
      "jobs",
      input.jobId
    );

    await mkdir(directory, { recursive: true });

    const fileName = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${input.extension}`;

    const filePath = path.join(directory, fileName);

    await writeFile(filePath, input.buffer);

    return {
      url: `/uploads/jobs/${input.jobId}/${fileName}`,
      storagePath: filePath,
    };
  }
}

export function getStorageProvider(): StorageProvider {
  // Future:
  // return new S3StorageProvider();

  return new LocalStorageProvider();
}