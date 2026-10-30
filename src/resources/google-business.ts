import type { PostProxy } from "../client";
import type { SearchKeywordsResponse } from "../types";

type GbpResponse = Record<string, unknown>;

interface ReadOptions {
  profileGroupId?: string;
}

interface WriteOptions {
  profileGroupId?: string;
  idempotencyKey?: string;
}

// Manages a Google Business Profile location's own data — hours, attributes,
// services, menus, action links and photos — separate from posting to it.
//
// `locationId` is the placement id from `profiles.placements(profileId)`.
// Google's payloads are camelCased and passed through untouched, so you can
// PATCH back exactly what you GET. Updates take a `fields` list naming which
// top-level fields to change (Google's update mask).
export class GoogleBusinessResource {
  private client: PostProxy;

  constructor(client: PostProxy) {
    this.client = client;
  }

  private path(profileId: string, action: string): string {
    return `/profiles/${profileId}/google_business/${action}`;
  }

  private async read(
    profileId: string,
    action: string,
    locationId: string,
    query: Record<string, string | number | boolean | undefined>,
    options: ReadOptions,
  ): Promise<GbpResponse> {
    const params: Record<string, string> = { location_id: locationId };
    for (const [key, value] of Object.entries(query)) {
      if (value != null) params[key] = String(value);
    }
    return (await this.client.request("GET", this.path(profileId, action), {
      params,
      profileGroupId: options.profileGroupId,
    })) as GbpResponse;
  }

  private async write(
    method: string,
    profileId: string,
    action: string,
    locationId: string,
    body: Record<string, unknown>,
    options: WriteOptions,
  ): Promise<GbpResponse> {
    const json: Record<string, unknown> = { location_id: locationId };
    for (const [key, value] of Object.entries(body)) {
      if (value != null) json[key] = value;
    }
    return (await this.client.request(method, this.path(profileId, action), {
      json,
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as GbpResponse;
  }

  private async remove(
    profileId: string,
    action: string,
    locationId: string,
    query: Record<string, string>,
    options: WriteOptions,
  ): Promise<GbpResponse> {
    return (await this.client.request("DELETE", this.path(profileId, action), {
      params: { location_id: locationId, ...query },
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as GbpResponse;
  }

  // --- Location ---

  async location(
    profileId: string,
    locationId: string,
    options: ReadOptions & { readMask?: string } = {},
  ): Promise<GbpResponse> {
    return this.read(profileId, "location", locationId, { read_mask: options.readMask }, options);
  }

  // `location` holds the Google fields to change (e.g. `title`,
  // `phoneNumbers`, `websiteUri`); `fields` names them.
  async updateLocation(
    profileId: string,
    locationId: string,
    fields: string[],
    location: Record<string, unknown>,
    options: WriteOptions = {},
  ): Promise<GbpResponse> {
    return this.write("PATCH", profileId, "update_location", locationId, { ...location, fields }, options);
  }

  async availableLocationCategories(
    profileId: string,
    locationId: string,
    regionCode: string,
    options: ReadOptions & {
      languageCode?: string;
      filter?: string;
      view?: string;
      pageSize?: number;
      pageToken?: string;
    } = {},
  ): Promise<GbpResponse> {
    return this.read(
      profileId,
      "available_location_categories",
      locationId,
      {
        region_code: regionCode,
        language_code: options.languageCode,
        filter: options.filter,
        view: options.view,
        page_size: options.pageSize,
        page_token: options.pageToken,
      },
      options,
    );
  }

  async updateHours(
    profileId: string,
    locationId: string,
    hours: {
      fields?: string[];
      regularHours?: Record<string, unknown>;
      specialHours?: Record<string, unknown>;
      moreHours?: Record<string, unknown>[];
    },
    options: WriteOptions = {},
  ): Promise<GbpResponse> {
    return this.write("PATCH", profileId, "update_hours", locationId, hours, options);
  }

  // --- Attributes ---

  async attributes(
    profileId: string,
    locationId: string,
    options: ReadOptions = {},
  ): Promise<GbpResponse> {
    return this.read(profileId, "attributes", locationId, {}, options);
  }

  async availableAttributes(
    profileId: string,
    locationId: string,
    options: ReadOptions & {
      categoryName?: string;
      regionCode?: string;
      languageCode?: string;
      showAll?: boolean;
      pageSize?: number;
      pageToken?: string;
    } = {},
  ): Promise<GbpResponse> {
    return this.read(
      profileId,
      "available_attributes",
      locationId,
      {
        category_name: options.categoryName,
        region_code: options.regionCode,
        language_code: options.languageCode,
        show_all: options.showAll,
        page_size: options.pageSize,
        page_token: options.pageToken,
      },
      options,
    );
  }

  async updateAttributes(
    profileId: string,
    locationId: string,
    attributes: Record<string, unknown>[],
    options: WriteOptions & { attributeMask?: string[] } = {},
  ): Promise<GbpResponse> {
    return this.write(
      "PATCH",
      profileId,
      "update_attributes",
      locationId,
      { attributes, attribute_mask: options.attributeMask },
      options,
    );
  }

  // --- Services & food menus ---

  async serviceList(
    profileId: string,
    locationId: string,
    options: ReadOptions = {},
  ): Promise<GbpResponse> {
    return this.read(profileId, "service_list", locationId, {}, options);
  }

  async updateServiceList(
    profileId: string,
    locationId: string,
    serviceItems: Record<string, unknown>[],
    options: WriteOptions & { fields?: string[] } = {},
  ): Promise<GbpResponse> {
    return this.write(
      "PATCH",
      profileId,
      "update_service_list",
      locationId,
      { serviceItems, fields: options.fields },
      options,
    );
  }

  async foodMenus(
    profileId: string,
    locationId: string,
    options: ReadOptions & { fields?: string[] } = {},
  ): Promise<GbpResponse> {
    return this.read(profileId, "food_menus", locationId, { fields: options.fields?.join(",") }, options);
  }

  async updateFoodMenus(
    profileId: string,
    locationId: string,
    menus: Record<string, unknown>[],
    options: WriteOptions & { fields?: string[] } = {},
  ): Promise<GbpResponse> {
    return this.write(
      "PATCH",
      profileId,
      "update_food_menus",
      locationId,
      { menus, fields: options.fields },
      options,
    );
  }

  // --- Place action links (booking, ordering, ...) ---

  async placeActionLinks(
    profileId: string,
    locationId: string,
    options: ReadOptions & { pageSize?: number; pageToken?: string } = {},
  ): Promise<GbpResponse> {
    return this.read(
      profileId,
      "place_action_links",
      locationId,
      { page_size: options.pageSize, page_token: options.pageToken },
      options,
    );
  }

  async availablePlaceActionTypes(
    profileId: string,
    locationId: string,
    options: ReadOptions & {
      languageCode?: string;
      pageSize?: number;
      pageToken?: string;
    } = {},
  ): Promise<GbpResponse> {
    return this.read(
      profileId,
      "available_place_action_types",
      locationId,
      {
        language_code: options.languageCode,
        page_size: options.pageSize,
        page_token: options.pageToken,
      },
      options,
    );
  }

  // `placeActionType` is e.g. APPOINTMENT, ONLINE_APPOINTMENT,
  // DINING_RESERVATION, FOOD_ORDERING, FOOD_DELIVERY, FOOD_TAKEOUT, SHOP_ONLINE.
  async createPlaceActionLink(
    profileId: string,
    locationId: string,
    link: { uri: string; placeActionType: string; isPreferred?: boolean },
    options: WriteOptions = {},
  ): Promise<GbpResponse> {
    return this.write(
      "POST",
      profileId,
      "create_place_action_link",
      locationId,
      {
        uri: link.uri,
        place_action_type: link.placeActionType,
        is_preferred: link.isPreferred,
      },
      options,
    );
  }

  // `name` is the link's resource name from `placeActionLinks()`.
  async updatePlaceActionLink(
    profileId: string,
    locationId: string,
    name: string,
    fields: string[],
    link: { uri?: string; placeActionType?: string; isPreferred?: boolean },
    options: WriteOptions = {},
  ): Promise<GbpResponse> {
    return this.write(
      "PATCH",
      profileId,
      "update_place_action_link",
      locationId,
      {
        name,
        fields,
        uri: link.uri,
        place_action_type: link.placeActionType,
        is_preferred: link.isPreferred,
      },
      options,
    );
  }

  async deletePlaceActionLink(
    profileId: string,
    locationId: string,
    name: string,
    options: WriteOptions = {},
  ): Promise<GbpResponse> {
    return this.remove(profileId, "delete_place_action_link", locationId, { name }, options);
  }

  // --- Media ---

  async media(
    profileId: string,
    locationId: string,
    options: ReadOptions & { pageSize?: number; pageToken?: string } = {},
  ): Promise<GbpResponse> {
    return this.read(
      profileId,
      "media",
      locationId,
      { page_size: options.pageSize, page_token: options.pageToken },
      options,
    );
  }

  async createMedia(
    profileId: string,
    locationId: string,
    mediaUrl: string,
    options: WriteOptions & {
      // e.g. COVER, PROFILE, LOGO, EXTERIOR, INTERIOR, PRODUCT, ADDITIONAL.
      category?: string;
      mediaFormat?: "PHOTO" | "VIDEO";
      description?: string;
    } = {},
  ): Promise<GbpResponse> {
    return this.write(
      "POST",
      profileId,
      "create_media",
      locationId,
      {
        media_url: mediaUrl,
        category: options.category,
        media_format: options.mediaFormat,
        description: options.description,
      },
      options,
    );
  }

  // `mediaName` is the item's resource name from `media()`.
  async deleteMedia(
    profileId: string,
    locationId: string,
    mediaName: string,
    options: WriteOptions = {},
  ): Promise<GbpResponse> {
    return this.remove(profileId, "delete_media", locationId, { media_name: mediaName }, options);
  }

  // --- Search keywords ---

  // The searches that showed the location in Google Search and Maps, month by
  // month. Months are "YYYY-MM"; the range is at most 12 months. Unlike the
  // rest of this resource, the response is PostProxy-shaped (snake_case).
  async searchKeywords(
    profileId: string,
    locationId: string,
    options: ReadOptions & { fromMonth?: string; toMonth?: string } = {},
  ): Promise<SearchKeywordsResponse> {
    return (await this.read(
      profileId,
      "search_keywords",
      locationId,
      { from_month: options.fromMonth, to_month: options.toMonth },
      options,
    )) as unknown as SearchKeywordsResponse;
  }
}
