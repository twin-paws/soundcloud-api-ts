import type { CreatePlaylistParams } from "../playlists/createPlaylist.js";
import type { UpdateTrackParams } from "../tracks/updateTrack.js";

/** Keep JSON for metadata-only requests. Artwork requires multipart fields. */
export function metadataBody(
  resource: "track" | "playlist",
  params: UpdateTrackParams | CreatePlaylistParams,
): FormData | Record<string, unknown> {
  if (!params.artwork_data) return { [resource]: params };

  const form = new FormData();
  form.append(`${resource}[artwork_data]`, params.artwork_data);
  // SoundCloud expects one comma-separated field for the entire playlist.
  if ("tracks" in params && params.tracks?.length) {
    form.append("playlist[tracks][][urn]", params.tracks.map(track => track.urn).join(","));
  }
  for (const [key, value] of Object.entries(params)) {
    if (key === "artwork_data" || key === "tracks" || value === undefined) continue;
    form.append(`${resource}[${key}]`, String(value));
  }
  return form;
}
