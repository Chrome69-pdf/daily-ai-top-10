import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  get,
  head,
  list,
  put,
} from "@vercel/blob";
import type { z } from "zod";

export class StorageConflictError extends Error {
  constructor(key: string) {
    super(`Storage precondition failed for key: ${key}`);
    this.name = "StorageConflictError";
  }
}

export type PutJsonOptions = {
  allowOverwrite?: boolean;
  ifMatch?: string;
  cacheControlMaxAge?: number;
};

export type GetJsonOptions = {
  bypassCache?: boolean;
};

export interface StorageAdapter {
  readonly kind: "vercel-blob" | "local-fs";
  getJson<T>(key: string, schema: z.ZodType<T>, options?: GetJsonOptions): Promise<T | null>;
  getJsonWithMeta<T>(
    key: string,
    schema: z.ZodType<T>,
    options?: GetJsonOptions
  ): Promise<{ data: T; etag: string } | null>;
  putJson(key: string, data: unknown, options?: PutJsonOptions): Promise<{ etag: string }>;
  listKeys(prefix: string): Promise<string[]>;
}

function normalizeStorageKey(key: string): string {
  const cleaned = key.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!cleaned || cleaned.includes("..") || cleaned.startsWith("/")) {
    throw new Error(`Invalid storage key: ${key}`);
  }
  return cleaned;
}

function computeEtag(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

export class LocalFileStorageAdapter implements StorageAdapter {
  readonly kind = "local-fs" as const;
  private readonly baseDir: string;

  constructor(baseDir: string = path.join(process.cwd(), ".local-storage")) {
    this.baseDir = path.resolve(/*turbopackIgnore: true*/ baseDir);
  }

  private resolveKeyPath(key: string): string {
    const safeKey = normalizeStorageKey(key);
    const fullPath = path.resolve(/*turbopackIgnore: true*/ this.baseDir, safeKey);
    if (!fullPath.startsWith(this.baseDir + path.sep) && fullPath !== this.baseDir) {
      throw new Error(`Path traversal rejected for key: ${key}`);
    }
    return fullPath;
  }

  async getJson<T>(
    key: string,
    schema: z.ZodType<T>,
    options?: GetJsonOptions
  ): Promise<T | null> {
    const result = await this.getJsonWithMeta(key, schema, options);
    return result ? result.data : null;
  }

  async getJsonWithMeta<T>(
    key: string,
    schema: z.ZodType<T>,
    _options?: GetJsonOptions
  ): Promise<{ data: T; etag: string } | null> {
    void _options;
    const filePath = this.resolveKeyPath(key);
    let raw: string;
    try {
      raw = await readFile(filePath, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === "ENOENT") {
        return null;
      }
      throw error;
    }

    try {
      const parsedJson: unknown = JSON.parse(raw);
      const validated = schema.safeParse(parsedJson);
      if (!validated.success) return null;
      return { data: validated.data, etag: computeEtag(raw) };
    } catch {
      return null;
    }
  }

  async putJson(
    key: string,
    data: unknown,
    options: PutJsonOptions = {}
  ): Promise<{ etag: string }> {
    const filePath = this.resolveKeyPath(key);
    await mkdir(path.dirname(filePath), { recursive: true });

    let existingRaw: string | null = null;
    try {
      existingRaw = await readFile(filePath, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === "ENOENT") {
        existingRaw = null;
      } else {
        throw error;
      }
    }

    if (options.ifMatch !== undefined && options.allowOverwrite === false) {
      throw new Error(
        "ifMatch and allowOverwrite: false are contradictory. ifMatch is used for conditional overwrites, which requires allowOverwrite to be true."
      );
    }

    if (options.ifMatch !== undefined) {
      if (existingRaw === null || computeEtag(existingRaw) !== options.ifMatch) {
        throw new StorageConflictError(key);
      }
    } else if (options.allowOverwrite === false && existingRaw !== null) {
      throw new StorageConflictError(key);
    }

    const body = JSON.stringify(data, null, 2);
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(tmpPath, body, "utf8");
    await rename(tmpPath, filePath);

    return { etag: computeEtag(body) };
  }

  async listKeys(prefix: string): Promise<string[]> {
    const safePrefix = prefix ? normalizeStorageKey(prefix) : "";
    const results: string[] = [];

    async function walk(dir: string, relBase: string): Promise<void> {
      let entries;
      try {
        entries = await readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }

      for (const entry of entries) {
        const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walk(fullPath, relPath);
        } else if (entry.isFile() && !entry.name.endsWith(".tmp")) {
          if (!safePrefix || relPath.startsWith(safePrefix)) {
            results.push(relPath);
          }
        }
      }
    }

    await walk(this.baseDir, "");
    return results.sort();
  }
}

export class VercelBlobStorageAdapter implements StorageAdapter {
  readonly kind = "vercel-blob" as const;

  async getJson<T>(
    key: string,
    schema: z.ZodType<T>,
    options?: GetJsonOptions
  ): Promise<T | null> {
    const result = await this.getJsonWithMeta(key, schema, options);
    return result ? result.data : null;
  }

  async getJsonWithMeta<T>(
    key: string,
    schema: z.ZodType<T>,
    options: GetJsonOptions = {}
  ): Promise<{ data: T; etag: string } | null> {
    const safeKey = normalizeStorageKey(key);
    let text: string;
    let etag: string;

    try {
      if (options.bypassCache) {
        const meta = await head(safeKey);
        const fetchUrl = new URL(meta.url);
        fetchUrl.searchParams.set("etag", meta.etag);
        const res = await fetch(fetchUrl.toString(), { cache: "no-store" });
        if (res.status === 404) return null;
        if (!res.ok) {
          throw new Error(`Blob fetch failed for ${safeKey}: HTTP ${res.status}`);
        }
        text = await res.text();
        etag = meta.etag;
      } else {
        const response = await get(safeKey, {
          access: "public",
          useCache: true,
        });
        if (!response) {
          return null;
        }
        if (response.statusCode !== 200 || !response.stream) {
          throw new Error(
            `Blob get failed for ${safeKey}: HTTP ${response.statusCode}`
          );
        }
        text = await new Response(response.stream).text();
        etag = response.blob.etag;
      }
    } catch (error) {
      if (error instanceof BlobNotFoundError) {
        return null;
      }
      throw error;
    }

    try {
      const parsedJson: unknown = JSON.parse(text);
      const validated = schema.safeParse(parsedJson);
      if (!validated.success) return null;
      return { data: validated.data, etag };
    } catch {
      return null;
    }
  }

  async putJson(
    key: string,
    data: unknown,
    options: PutJsonOptions = {}
  ): Promise<{ etag: string }> {
    const safeKey = normalizeStorageKey(key);
    const body = JSON.stringify(data, null, 2);

    try {
      const result = await put(safeKey, body, {
        access: "public",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: options.allowOverwrite ?? true,
        ifMatch: options.ifMatch,
        cacheControlMaxAge: options.cacheControlMaxAge,
      });
      return { etag: result.etag };
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) {
        throw new StorageConflictError(safeKey);
      }
      throw error;
    }
  }

  async listKeys(prefix: string): Promise<string[]> {
    const safePrefix = prefix ? normalizeStorageKey(prefix) : undefined;
    const keys: string[] = [];
    let cursor: string | undefined;

    do {
      const page = await list({ prefix: safePrefix, cursor, limit: 1000 });
      for (const blob of page.blobs) {
        keys.push(blob.pathname);
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);

    return keys.sort();
  }
}

let cachedDefaultAdapter: StorageAdapter | null = null;

export function hasRemoteBlobConfig(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID
  );
}

export function getDefaultStorageAdapter(): StorageAdapter {
  if (cachedDefaultAdapter) return cachedDefaultAdapter;
  cachedDefaultAdapter = hasRemoteBlobConfig()
    ? new VercelBlobStorageAdapter()
    : new LocalFileStorageAdapter();
  return cachedDefaultAdapter;
}
