import { expect, it, vi } from "vitest";
import { SoundCloudClient } from "../index.js";

function setup() {
  const fetch = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => Response.json({}));
  const client = new SoundCloudClient({ clientId: "id", clientSecret: "secret", fetch });
  client.setToken("token");
  return { client, fetch };
}

const artwork_data = new File(["cover"], "cover.jpg", { type: "image/jpeg" });

it("preserves quiet mode flags in both JSON and multipart track updates", async () => {
  const { client, fetch } = setup();
  const track = { reveal_stats: false, reveal_comments: true, metadata_artist: "Artist" };
  await client.tracks.update(1, track);
  expect(JSON.parse(fetch.mock.calls[0][1]?.body as string)).toEqual({ track });

  await client.tracks.update(1, { ...track, artwork_data, genre: undefined });
  const form = fetch.mock.calls[1][1]?.body as FormData;
  expect(form.get("track[reveal_stats]")).toBe("false");
  expect(form.get("track[reveal_comments]")).toBe("true");
  expect(form.get("track[metadata_artist]")).toBe("Artist");
  expect(form.has("track[genre]")).toBe(false);
  expect(form.get("track[artwork_data]")).toBe(artwork_data);
});

it("creates a playlist with artwork and ordered track URNs", async () => {
  const { client, fetch } = setup();
  const urns = ["soundcloud:tracks:2", "soundcloud:tracks:1"];
  await client.playlists.create({ title: "Mix", artwork_data, tracks: urns.map(urn => ({ urn })) });
  const form = fetch.mock.calls[0][1]?.body as FormData;
  expect(form.get("playlist[title]")).toBe("Mix");
  expect(form.get("playlist[artwork_data]")).toBe(artwork_data);
  expect(form.get("playlist[tracks][][urn]")).toBe(urns.join(","));
});
