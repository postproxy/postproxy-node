import type { PostProxy } from "../client";
import type { ListResponse, WhatsAppTemplate } from "../types";

export interface WhatsAppTemplateInput {
  name: string;
  // MARKETING, UTILITY or AUTHENTICATION.
  category: string;
  language: string;
  parameter_format?: "POSITIONAL" | "NAMED";
  // Meta's component objects (HEADER, BODY, FOOTER, BUTTONS).
  components?: Record<string, unknown>[];
  // Create from Meta's template library instead of `components`.
  library_template_name?: string;
  library_template_body_inputs?: Record<string, unknown>;
  library_template_button_inputs?: Record<string, unknown>[];
  message_send_ttl_seconds?: number;
}

// WhatsApp message templates, which live on the WhatsApp Business account
// (the profile). A template is addressed by its PostProxy id, Meta's id, or
// its name — pass `language` with a name that exists in several languages.
export class WhatsAppTemplatesResource {
  private client: PostProxy;

  constructor(client: PostProxy) {
    this.client = client;
  }

  private path(profileId: string, id?: string): string {
    const base = `/profiles/${profileId}/templates`;
    return id == null ? base : `${base}/${encodeURIComponent(id)}`;
  }

  // `refresh: true` re-reads the templates from Meta first.
  async list(
    profileId: string,
    options: {
      name?: string;
      language?: string;
      status?: string;
      refresh?: boolean;
      profileGroupId?: string;
    } = {},
  ): Promise<ListResponse<WhatsAppTemplate>> {
    const params: Record<string, string> = {};
    if (options.name != null) params.name = options.name;
    if (options.language != null) params.language = options.language;
    if (options.status != null) params.status = options.status;
    if (options.refresh != null) params.refresh = String(options.refresh);

    return (await this.client.request("GET", this.path(profileId), {
      params,
      profileGroupId: options.profileGroupId,
    })) as ListResponse<WhatsAppTemplate>;
  }

  async get(
    profileId: string,
    id: string,
    options: { language?: string; profileGroupId?: string } = {},
  ): Promise<WhatsAppTemplate> {
    return (await this.client.request("GET", this.path(profileId, id), {
      params: options.language != null ? { language: options.language } : undefined,
      profileGroupId: options.profileGroupId,
    })) as WhatsAppTemplate;
  }

  // Submitted to Meta for review; follow `status` via `get()` or the
  // `message_template.status_updated` webhook.
  async create(
    profileId: string,
    template: WhatsAppTemplateInput,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<WhatsAppTemplate> {
    return (await this.client.request("POST", this.path(profileId), {
      json: { ...template },
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as WhatsAppTemplate;
  }

  async update(
    profileId: string,
    id: string,
    changes: {
      components?: Record<string, unknown>[];
      message_send_ttl_seconds?: number;
    },
    options: {
      language?: string;
      profileGroupId?: string;
      idempotencyKey?: string;
    } = {},
  ): Promise<WhatsAppTemplate> {
    return (await this.client.request("PATCH", this.path(profileId, id), {
      params: options.language != null ? { language: options.language } : undefined,
      json: { ...changes },
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as WhatsAppTemplate;
  }

  // Deleting by name without `language` removes every language of the template.
  async delete(
    profileId: string,
    id: string,
    options: {
      language?: string;
      profileGroupId?: string;
      idempotencyKey?: string;
    } = {},
  ): Promise<Record<string, unknown>> {
    return (await this.client.request("DELETE", this.path(profileId, id), {
      params: options.language != null ? { language: options.language } : undefined,
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as Record<string, unknown>;
  }

  // Meta's ready-made template library.
  async library(
    profileId: string,
    options: { name?: string; language?: string; profileGroupId?: string } = {},
  ): Promise<Record<string, unknown>> {
    const params: Record<string, string> = {};
    if (options.name != null) params.name = options.name;
    if (options.language != null) params.language = options.language;

    return (await this.client.request("GET", `${this.path(profileId)}/library`, {
      params,
      profileGroupId: options.profileGroupId,
    })) as Record<string, unknown>;
  }
}
