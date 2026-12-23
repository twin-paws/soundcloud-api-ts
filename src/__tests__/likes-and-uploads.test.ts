import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { SoundCloudClient, SoundCloudError, type SoundCloudUploadEligibility } from "../index.js";

function clientWith(json: unknown) {
  const client = new SoundCloudClient({
    clientId: "id",
    clientSecret: "secret",
    fetch: async () => Response.json(json),
  });
  client.setToken("user");
  return client;
}

describe("likes and upload limits", () => {
  it("preserves timestamps on all three kinds of likes and allows them to be absent", async () => {
    const liked_at = "2026/11/17 12:00:00 +0000";
    const own = clientWith({ collection: [{ liked_at }] }).me;
    const other = clientWith({ collection: [{}] }).users;
    for (const page of await Promise.all([
      own.getLikesTracks(), own.getLikesPlaylists(), own.getLikesSystemPlaylists(),
    ])) {
      expectTypeOf(page.collection[0].liked_at).toEqualTypeOf<string | undefined>();
      expect(page.collection[0].liked_at).toBe(liked_at);
    }
    for (const page of await Promise.all([
      other.getLikesTracks(1), other.getLikesPlaylists(1), other.getLikesSystemPlaylists(1),
    ])) {
      expect(page.collection[0].liked_at).toBeUndefined();
    }
  });

  it.each([
    null,
    { upload_allowed: false, resume_at: "2026/11/17 12:00:00 +0000", remaining_uploads: 0, remaining_duration_seconds: 0 },
    { upload_allowed: true, resume_at: null, remaining_uploads: null, remaining_duration_seconds: null },
  ])("preserves eligibility on /me: %j", async (upload_eligibility) => {
    const me = await clientWith({ upload_eligibility }).me.getMe();
    expectTypeOf(me.upload_eligibility).toEqualTypeOf<SoundCloudUploadEligibility | null | undefined>();
    expect(me.upload_eligibility).toEqual(upload_eligibility);
  });

  it("exposes the uploader limit and resume time after retries", async () => {
    const body = { error_code: "track_creation_limit_reached", resume_at: "2026/11/17 12:00:00 +0000" };
    vi.useFakeTimers();
    vi.stubGlobal("fetch", async () => Response.json(body, { status: 429 }));
    try {
      const result = clientWith({}).tracks.upload({ title: "Test", asset_data: new Blob(["audio"]) });
      const check = expect(result).rejects.toMatchObject({
        status: 429, errorCode: body.error_code, body,
      });
      await vi.runAllTimersAsync();
      await check;
      expectTypeOf<SoundCloudError["body"]>().toMatchTypeOf<{ resume_at?: string | null } | undefined>();
    } finally {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });
});
