import { describe, it, expect } from "vitest";
import { createMockClient } from "./setup.js";

const BASE = "/api/profiles/prof_gbp/google_business";

describe("Google Business Resource", () => {
  it("reads the location with a read mask", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { title: "Cafe" } });
    const result = await client.googleBusiness.location("prof_gbp", "loc_1", { readMask: "title,phoneNumbers" });
    expect(result.title).toBe("Cafe");
    const url = new URL(getRequests()[0].url);
    expect(url.pathname).toBe(`${BASE}/location`);
    expect(url.searchParams.get("location_id")).toBe("loc_1");
    expect(url.searchParams.get("read_mask")).toBe("title,phoneNumbers");
  });

  it("updates the location with a field mask", async () => {
    const { client, getRequests } = createMockClient({ responseBody: {} });
    await client.googleBusiness.updateLocation("prof_gbp", "loc_1", ["websiteUri"], { websiteUri: "https://acme.test" });
    const req = getRequests()[0];
    expect(req.method).toBe("PATCH");
    expect(req.url).toContain(`${BASE}/update_location`);
    expect(req.body).toEqual({ location_id: "loc_1", websiteUri: "https://acme.test", fields: ["websiteUri"] });
  });

  it("lists available categories with region code", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { categories: [] } });
    await client.googleBusiness.availableLocationCategories("prof_gbp", "loc_1", "US", { pageSize: 50 });
    const url = new URL(getRequests()[0].url);
    expect(url.searchParams.get("region_code")).toBe("US");
    expect(url.searchParams.get("page_size")).toBe("50");
    expect(url.searchParams.has("filter")).toBe(false);
  });

  it("updates hours passing Google's camelCase shape", async () => {
    const { client, getRequests } = createMockClient({ responseBody: {} });
    const regularHours = { periods: [{ openDay: "MONDAY", openTime: { hours: 9 }, closeDay: "MONDAY", closeTime: { hours: 17 } }] };
    await client.googleBusiness.updateHours("prof_gbp", "loc_1", { fields: ["regularHours"], regularHours });
    expect(getRequests()[0].body).toEqual({ location_id: "loc_1", fields: ["regularHours"], regularHours });
  });

  it("updates attributes, service list and food menus", async () => {
    const { client, getRequests } = createMockClient({ responseBody: {} });
    await client.googleBusiness.updateAttributes("prof_gbp", "loc_1", [{ name: "attributes/has_wifi", values: [true] }], { attributeMask: ["attributes/has_wifi"] });
    await client.googleBusiness.updateServiceList("prof_gbp", "loc_1", [{ freeFormServiceItem: {} }]);
    await client.googleBusiness.updateFoodMenus("prof_gbp", "loc_1", [{ labels: [] }], { fields: ["menus"] });
    const [attrs, services, menus] = getRequests();
    expect(attrs.url).toContain("/update_attributes");
    expect(attrs.body).toEqual({ location_id: "loc_1", attributes: [{ name: "attributes/has_wifi", values: [true] }], attribute_mask: ["attributes/has_wifi"] });
    expect(services.body).toEqual({ location_id: "loc_1", serviceItems: [{ freeFormServiceItem: {} }] });
    expect(menus.body).toEqual({ location_id: "loc_1", menus: [{ labels: [] }], fields: ["menus"] });
  });

  it("reads attributes, services and menus", async () => {
    const { client, getRequests } = createMockClient({ responseBody: {} });
    await client.googleBusiness.attributes("prof_gbp", "loc_1");
    await client.googleBusiness.availableAttributes("prof_gbp", "loc_1", { showAll: true });
    await client.googleBusiness.serviceList("prof_gbp", "loc_1");
    await client.googleBusiness.foodMenus("prof_gbp", "loc_1", { fields: ["menus", "name"] });
    const urls = getRequests().map((r) => new URL(r.url));
    expect(urls.map((u) => u.pathname)).toEqual([
      `${BASE}/attributes`,
      `${BASE}/available_attributes`,
      `${BASE}/service_list`,
      `${BASE}/food_menus`,
    ]);
    expect(urls[1].searchParams.get("show_all")).toBe("true");
    expect(urls[3].searchParams.get("fields")).toBe("menus,name");
  });

  it("manages place action links", async () => {
    const { client, getRequests } = createMockClient({ responseBody: {} });
    await client.googleBusiness.placeActionLinks("prof_gbp", "loc_1");
    await client.googleBusiness.availablePlaceActionTypes("prof_gbp", "loc_1", { languageCode: "en" });
    await client.googleBusiness.createPlaceActionLink("prof_gbp", "loc_1", { uri: "https://book.test", placeActionType: "APPOINTMENT", isPreferred: true });
    await client.googleBusiness.updatePlaceActionLink("prof_gbp", "loc_1", "locations/1/placeActionLinks/2", ["uri"], { uri: "https://book2.test" });
    await client.googleBusiness.deletePlaceActionLink("prof_gbp", "loc_1", "locations/1/placeActionLinks/2");
    const [list, types, create, update, del] = getRequests();
    expect(list.method).toBe("GET");
    expect(new URL(types.url).searchParams.get("language_code")).toBe("en");
    expect(create.method).toBe("POST");
    expect(create.body).toEqual({ location_id: "loc_1", uri: "https://book.test", place_action_type: "APPOINTMENT", is_preferred: true });
    expect(update.method).toBe("PATCH");
    expect(update.body).toEqual({ location_id: "loc_1", name: "locations/1/placeActionLinks/2", fields: ["uri"], uri: "https://book2.test" });
    expect(del.method).toBe("DELETE");
    const delUrl = new URL(del.url);
    expect(delUrl.pathname).toBe(`${BASE}/delete_place_action_link`);
    expect(delUrl.searchParams.get("name")).toBe("locations/1/placeActionLinks/2");
    expect(delUrl.searchParams.get("location_id")).toBe("loc_1");
  });

  it("manages media", async () => {
    const { client, getRequests } = createMockClient({ responseBody: {} });
    await client.googleBusiness.media("prof_gbp", "loc_1", { pageSize: 10 });
    await client.googleBusiness.createMedia("prof_gbp", "loc_1", "https://img.test/a.jpg", { category: "COVER", mediaFormat: "PHOTO" });
    await client.googleBusiness.deleteMedia("prof_gbp", "loc_1", "accounts/1/locations/1/media/9");
    const [list, create, del] = getRequests();
    expect(new URL(list.url).searchParams.get("page_size")).toBe("10");
    expect(create.body).toEqual({ location_id: "loc_1", media_url: "https://img.test/a.jpg", category: "COVER", media_format: "PHOTO" });
    expect(del.method).toBe("DELETE");
    expect(new URL(del.url).searchParams.get("media_name")).toBe("accounts/1/locations/1/media/9");
  });

  it("reads search keywords", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: {
        months: [
          {
            month: "2026-07",
            keywords: [
              { keyword: "coffee near me", impressions: 245, impressions_threshold: null },
              { keyword: "acme coffee", impressions: null, impressions_threshold: 15 },
            ],
          },
        ],
      },
    });
    const result = await client.googleBusiness.searchKeywords("prof_gbp", "loc_1", {
      fromMonth: "2026-07",
      toMonth: "2026-09",
    });
    expect(result.months[0].keywords[1].impressions_threshold).toBe(15);
    const url = new URL(getRequests()[0].url);
    expect(url.pathname).toBe(`${BASE}/search_keywords`);
    expect(url.searchParams.get("location_id")).toBe("loc_1");
    expect(url.searchParams.get("from_month")).toBe("2026-07");
    expect(url.searchParams.get("to_month")).toBe("2026-09");
  });
});
