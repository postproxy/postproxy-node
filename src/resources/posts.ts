import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import type { PostProxy } from "../client";
import type {
  Post,
  PaginatedResponse,
  DeleteResponse,
  DeleteOnPlatformResponse,
  PlatformParams,
  StatsResponse,
  ThreadChildInput,
  MediaInput,
} from "../types";
import type { PostStatus, Platform } from "../constants";

function getMimeType(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase();
  const mimeTypes: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
    mp4: "video/mp4",
    mov: "video/quicktime",
    avi: "video/x-msvideo",
    webm: "video/webm",
  };
  return mimeTypes[ext ?? ""] ?? "application/octet-stream";
}

function mediaUrl(item: MediaInput): string {
  return typeof item === "string" ? item : item.url;
}

// `cover_file` is a local path unless it's a base64 data URL, which the API
// takes as a plain string.
function isLocalCoverFile(value: unknown): value is string {
  return typeof value === "string" && !value.startsWith("data:");
}

function hasLocalCoverFile(platforms?: PlatformParams): boolean {
  if (!platforms) return false;
  return Object.values(platforms).some((params) =>
    isLocalCoverFile((params as Record<string, unknown> | undefined)?.cover_file),
  );
}

async function fileBlob(filePath: string): Promise<Blob> {
  const fileData = await readFile(filePath);
  return new Blob([fileData], { type: getMimeType(filePath) });
}

// Platform params as flat form fields; a local `cover_file` is attached as a file.
async function appendPlatformParams(
  formData: FormData,
  platforms: PlatformParams,
): Promise<void> {
  for (const [platform, params] of Object.entries(platforms)) {
    if (!params) continue;
    for (const [key, value] of Object.entries(
      params as Record<string, unknown>,
    )) {
      if (value == null) continue;
      if (key === "cover_file" && isLocalCoverFile(value)) {
        formData.set(
          `platforms[${platform}][${key}]`,
          await fileBlob(value),
          basename(value),
        );
      } else if (Array.isArray(value)) {
        for (const item of value) {
          formData.append(`platforms[${platform}][${key}][]`, String(item));
        }
      } else if (typeof value === "object") {
        // Nested objects (`comment_dm`) travel as a JSON string.
        formData.set(`platforms[${platform}][${key}]`, JSON.stringify(value));
      } else {
        formData.set(`platforms[${platform}][${key}]`, String(value));
      }
    }
  }
}

export class PostsResource {
  private client: PostProxy;

  constructor(client: PostProxy) {
    this.client = client;
  }

  async list(options: {
    page?: number;
    perPage?: number;
    status?: PostStatus;
    platforms?: Platform[];
    scheduledAfter?: Date | string;
    // Only posts sent to this profile.
    profileId?: string;
    // Return each post in full, with `media`, insights and attachments.
    // Caps `perPage` at 100.
    includeMedia?: boolean;
    profileGroupId?: string;
  } = {}): Promise<PaginatedResponse<Post>> {
    const params: Record<string, string> = {};

    if (options.page != null) params.page = String(options.page);
    if (options.perPage != null) params.per_page = String(options.perPage);
    if (options.status) params.status = options.status;
    if (options.platforms) params.platforms = options.platforms.join(",");
    if (options.scheduledAfter) {
      params.scheduled_after =
        options.scheduledAfter instanceof Date
          ? options.scheduledAfter.toISOString()
          : options.scheduledAfter;
    }

    if (options.profileId) params.profile_id = options.profileId;
    if (options.includeMedia != null) {
      params.include_media = String(options.includeMedia);
    }

    return (await this.client.request("GET", "/posts", {
      params,
      profileGroupId: options.profileGroupId,
    })) as PaginatedResponse<Post>;
  }

  async get(
    id: string,
    options: { profileGroupId?: string } = {},
  ): Promise<Post> {
    return (await this.client.request("GET", `/posts/${id}`, {
      profileGroupId: options.profileGroupId,
    })) as Post;
  }

  async create(
    body: string,
    profiles: string[],
    options: {
      media?: MediaInput[];
      mediaFiles?: string[];
      platforms?: PlatformParams;
      thread?: ThreadChildInput[];
      scheduledAt?: Date | string;
      draft?: boolean;
      queueId?: string;
      queuePriority?: string;
      profileGroupId?: string;
      idempotencyKey?: string;
      // Publish even if an identical post was just submitted (skips the 409).
      skipDuplicateCheck?: boolean;
    } = {},
  ): Promise<Post> {
    const { media, mediaFiles, platforms, thread, scheduledAt, draft, queueId, queuePriority, profileGroupId, idempotencyKey, skipDuplicateCheck } =
      options;
    const headers = skipDuplicateCheck
      ? { "X-Skip-Duplicate-Check": "true" }
      : undefined;

    const hasThreadFiles = thread?.some((t) => t.mediaFiles && t.mediaFiles.length > 0);

    // Use multipart form data for file uploads
    if (
      (mediaFiles && mediaFiles.length > 0) ||
      hasThreadFiles ||
      hasLocalCoverFile(platforms)
    ) {
      const formData = new FormData();
      formData.set("post[body]", body);

      for (const profileId of profiles) {
        formData.append("profiles[]", profileId);
      }

      if (scheduledAt) {
        formData.set(
          "post[scheduled_at]",
          scheduledAt instanceof Date
            ? scheduledAt.toISOString()
            : scheduledAt,
        );
      }

      if (draft != null) {
        formData.set("post[draft]", String(draft));
      }

      if (queueId) {
        formData.set("queue_id", queueId);
      }

      if (queuePriority) {
        formData.set("queue_priority", queuePriority);
      }

      // Add URL-based media for the parent post
      if (media) {
        for (const item of media) {
          formData.append("media[]", mediaUrl(item));
        }
      }

      // Add platform params as flat form fields
      if (platforms) await appendPlatformParams(formData, platforms);

      // Read and attach files
      if (mediaFiles) {
        for (const filePath of mediaFiles) {
          const fileData = await readFile(filePath);
          const fileName = basename(filePath);
          const mimeType = getMimeType(filePath);
          const blob = new Blob([fileData], { type: mimeType });
          formData.append("media[]", blob, fileName);
        }
      }

      // Add thread children
      if (thread) {
        for (let i = 0; i < thread.length; i++) {
          const child = thread[i];
          formData.set(`thread[${i}][body]`, child.body);

          // URL-based media
          if (child.media) {
            for (const url of child.media) {
              formData.append(`thread[${i}][media][]`, url);
            }
          }

          // File-based media
          if (child.mediaFiles) {
            for (const filePath of child.mediaFiles) {
              const fileData = await readFile(filePath);
              const fileName = basename(filePath);
              const mimeType = getMimeType(filePath);
              const blob = new Blob([fileData], { type: mimeType });
              formData.append(`thread[${i}][media][]`, blob, fileName);
            }
          }
        }
      }

      return (await this.client.request("POST", "/posts", {
        formData,
        profileGroupId,
        idempotencyKey,
        headers,
      })) as Post;
    }

    // JSON request for URL-based media
    const payload: Record<string, unknown> = {
      post: {
        body,
        ...(scheduledAt && {
          scheduled_at:
            scheduledAt instanceof Date
              ? scheduledAt.toISOString()
              : scheduledAt,
        }),
        ...(draft != null && { draft }),
      },
      profiles,
      ...(media && { media }),
      ...(platforms && { platforms }),
      ...(thread && { thread }),
      ...(queueId && { queue_id: queueId }),
      ...(queuePriority && { queue_priority: queuePriority }),
    };

    return (await this.client.request("POST", "/posts", {
      json: payload,
      profileGroupId,
      idempotencyKey,
      headers,
    })) as Post;
  }

  // On a published post only `body`, `platforms.youtube.title`,
  // `platforms.pinterest.title` and `platforms.pinterest.destination_link`
  // can change; the edit is pushed to the platforms in the background
  // (`platform_post.edited` / `platform_post.edit_failed` webhooks).
  async update(
    id: string,
    options: {
      body?: string;
      profiles?: string[];
      media?: MediaInput[];
      mediaFiles?: string[];
      platforms?: PlatformParams;
      thread?: ThreadChildInput[];
      scheduledAt?: Date | string;
      draft?: boolean;
      queueId?: string;
      queuePriority?: string;
      profileGroupId?: string;
      idempotencyKey?: string;
    } = {},
  ): Promise<Post> {
    const {
      body,
      profiles,
      media,
      mediaFiles,
      platforms,
      thread,
      scheduledAt,
      draft,
      queueId,
      queuePriority,
      profileGroupId,
      idempotencyKey,
    } = options;

    const hasThreadFiles = thread?.some(
      (t) => t.mediaFiles && t.mediaFiles.length > 0,
    );

    // Use multipart form data for file uploads
    if (
      (mediaFiles && mediaFiles.length > 0) ||
      hasThreadFiles ||
      hasLocalCoverFile(platforms)
    ) {
      const formData = new FormData();

      if (body != null) formData.set("post[body]", body);

      if (scheduledAt) {
        formData.set(
          "post[scheduled_at]",
          scheduledAt instanceof Date
            ? scheduledAt.toISOString()
            : scheduledAt,
        );
      }

      if (draft != null) {
        formData.set("post[draft]", String(draft));
      }

      if (profiles) {
        for (const profileId of profiles) {
          formData.append("profiles[]", profileId);
        }
      }

      if (queueId) {
        formData.set("queue_id", queueId);
      }

      if (queuePriority) {
        formData.set("queue_priority", queuePriority);
      }

      if (media) {
        for (const item of media) {
          formData.append("media[]", mediaUrl(item));
        }
      }

      if (platforms) await appendPlatformParams(formData, platforms);

      if (mediaFiles) {
        for (const filePath of mediaFiles) {
          const fileData = await readFile(filePath);
          const fileName = basename(filePath);
          const mimeType = getMimeType(filePath);
          const blob = new Blob([fileData], { type: mimeType });
          formData.append("media[]", blob, fileName);
        }
      }

      if (thread) {
        for (let i = 0; i < thread.length; i++) {
          const child = thread[i];
          formData.set(`thread[${i}][body]`, child.body);

          if (child.media) {
            for (const url of child.media) {
              formData.append(`thread[${i}][media][]`, url);
            }
          }

          if (child.mediaFiles) {
            for (const filePath of child.mediaFiles) {
              const fileData = await readFile(filePath);
              const fileName = basename(filePath);
              const mimeType = getMimeType(filePath);
              const blob = new Blob([fileData], { type: mimeType });
              formData.append(`thread[${i}][media][]`, blob, fileName);
            }
          }
        }
      }

      return (await this.client.request("PATCH", `/posts/${id}`, {
        formData,
        profileGroupId,
        idempotencyKey,
      })) as Post;
    }

    const postFields: Record<string, unknown> = {};
    if (body != null) postFields.body = body;
    if (scheduledAt) {
      postFields.scheduled_at =
        scheduledAt instanceof Date ? scheduledAt.toISOString() : scheduledAt;
    }
    if (draft != null) postFields.draft = draft;

    const payload: Record<string, unknown> = {};
    if (Object.keys(postFields).length > 0) payload.post = postFields;
    if (profiles) payload.profiles = profiles;
    if (media) payload.media = media;
    if (platforms) payload.platforms = platforms;
    if (thread) payload.thread = thread;
    if (queueId) payload.queue_id = queueId;
    if (queuePriority) payload.queue_priority = queuePriority;

    return (await this.client.request("PATCH", `/posts/${id}`, {
      json: payload,
      profileGroupId,
      idempotencyKey,
    })) as Post;
  }

  async publishDraft(
    id: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<Post> {
    return (await this.client.request("POST", `/posts/${id}/publish`, {
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as Post;
  }

  async stats(
    postIds: string[],
    options: {
      profiles?: string[];
      from?: Date | string;
      to?: Date | string;
      profileGroupId?: string;
    } = {},
  ): Promise<StatsResponse> {
    const params: Record<string, string> = {
      post_ids: postIds.join(","),
    };

    if (options.profiles) params.profiles = options.profiles.join(",");
    if (options.from) {
      params.from =
        options.from instanceof Date
          ? options.from.toISOString()
          : options.from;
    }
    if (options.to) {
      params.to =
        options.to instanceof Date ? options.to.toISOString() : options.to;
    }

    return (await this.client.request("GET", "/posts/stats", {
      params,
      profileGroupId: options.profileGroupId,
    })) as StatsResponse;
  }

  async delete(
    id: string,
    options: {
      deleteOnPlatform?: boolean;
      profileGroupId?: string;
      idempotencyKey?: string;
    } = {},
  ): Promise<DeleteResponse> {
    const params: Record<string, string> = {};
    if (options.deleteOnPlatform != null) {
      params.delete_on_platform = String(options.deleteOnPlatform);
    }
    return (await this.client.request("DELETE", `/posts/${id}`, {
      params: Object.keys(params).length > 0 ? params : undefined,
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as DeleteResponse;
  }

  async deleteOnPlatform(
    id: string,
    options: {
      postProfileId?: string;
      profileId?: string;
      network?: string;
      profileGroupId?: string;
      idempotencyKey?: string;
    } = {},
  ): Promise<DeleteOnPlatformResponse> {
    const payload: Record<string, unknown> = {};
    if (options.postProfileId) payload.post_profile_id = options.postProfileId;
    if (options.profileId) payload.profile_id = options.profileId;
    if (options.network) payload.network = options.network;

    return (await this.client.request(
      "POST",
      `/posts/${id}/delete_on_platform`,
      {
        json: Object.keys(payload).length > 0 ? payload : undefined,
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as DeleteOnPlatformResponse;
  }
}
