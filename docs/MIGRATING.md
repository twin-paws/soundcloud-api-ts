# Migrating from soundcloud.ts

The [`soundcloud.ts`](https://github.com/Moestash/soundcloud.ts) repository was archived in December 2026 and is no longer maintained. This guide maps its API (as of its final release, 0.7.4) to `soundcloud-api-ts`.

Read [Before you switch](#before-you-switch) first. The two packages talk to different APIs, so this is not a drop-in replacement, and for some uses it is not a replacement at all.

## Before you switch

| | soundcloud.ts | soundcloud-api-ts |
|---|---|---|
| API | Undocumented `api-v2.soundcloud.com`, plus HTML scraping in the `*Alt` methods | Official `api.soundcloud.com` |
| Credentials | None required: a client ID is scraped from soundcloud.com when omitted | A registered app (client ID and client secret) |
| User auth | OAuth token copied from browser dev tools | OAuth 2.1 authorization code flow with PKCE |
| Token refresh | None | Automatic on 401 |
| Retries | None | Exponential backoff on 429/5xx and network errors, honours `Retry-After` |
| Downloading tracks to disk | Yes (`util.download*`) | No: returns stream URLs only |
| Typed errors | No | `SoundCloudError` |
| Runtime dependencies | 1 (`browser-id3-writer`) | 0 |
| Maintained | No (archived) | Yes |

Three things decide whether you can move:

1. **You need a registered SoundCloud app.** `soundcloud-api-ts` only speaks the official API, which requires a client ID and client secret issued by SoundCloud ([soundcloud.com/you/apps](https://soundcloud.com/you/apps)). If you cannot get app credentials, this package will not work for you.
2. **There is no downloader.** `downloadTrack`, `downloadTracks`, `downloadSearch`, `downloadLikes`, `downloadPlaylist` and `downloadSongCover` have no equivalent. You get stream URLs and handle playback yourself.
3. **Response shapes differ.** The official API and `api-v2` return different JSON for the same resource. For example, v2 tracks carry `media.transcodings`; the official API exposes streams through a separate endpoint. Expect to adjust field access, not just method names.

## Setup

```ts
// soundcloud.ts
import Soundcloud from "soundcloud.ts";

const soundcloud = new Soundcloud(); // scrapes a client ID
const authed = new Soundcloud(clientId, oauthToken); // values copied from dev tools
```

```ts
// soundcloud-api-ts
import { SoundCloudClient } from "soundcloud-api-ts";

const sc = new SoundCloudClient({
  clientId: process.env.SOUNDCLOUD_CLIENT_ID!,
  clientSecret: process.env.SOUNDCLOUD_CLIENT_SECRET!,
  redirectUri: "https://yourapp.com/callback", // only needed for user login
});

// Client-credentials token: enough for public tracks, users, playlists, search and resolve
const token = await sc.auth.getClientToken();
sc.setToken(token.access_token, token.refresh_token);
```

Cache that token and renew it with the refresh token rather than minting a new one on every start; new client-credentials exchanges are rate-limited. See the [auth guide](auth-guide.md) for that and for the user login flow.

## URLs and IDs

Every `soundcloud.ts` method accepts a URL, a `user/track` shorthand, or a numeric ID, and resolves it for you. `soundcloud-api-ts` methods take an ID or URN. If you start from a URL, resolve it first:

```ts
// soundcloud.ts
const track = await soundcloud.tracks.get("https://soundcloud.com/artist/track");
const id = await soundcloud.resolve.get("https://soundcloud.com/artist/track");

// soundcloud-api-ts
import { scFetchUrl, type SoundCloudTrack } from "soundcloud-api-ts";

// resolveUrl returns the API URL of the resource, not the resource itself
const apiUrl = await sc.resolve.resolveUrl("https://soundcloud.com/artist/track");
const track = await scFetchUrl<SoundCloudTrack>(apiUrl, token.access_token);
```

The `user/track` shorthand is not supported; pass a full `https://soundcloud.com/...` URL.

## Method mapping

### Tracks

| soundcloud.ts | soundcloud-api-ts | Notes |
|---|---|---|
| `tracks.get(idOrUrl)` | `sc.tracks.getTrack(id)` | Resolve URLs first |
| `tracks.getArray(ids)` | `sc.tracks.getTracks(ids)` | One request, max 200 IDs; chunk larger lists yourself |
| `tracks.search({ q })` | `sc.search.tracks(query, pageNumber?, { limit?, access? })` | v2-only filters are not available |
| `tracks.comments(idOrUrl)` | `sc.tracks.getComments(id, limit?)` | Returns one page; see [Pagination](#pagination) |
| `tracks.related(idOrUrl, limit?)` | `sc.tracks.getRelated(id, limit?)` | |
| `tracks.getAlt(url)`, `tracks.searchAlt(query)` | — | HTML scraping; use the methods above |

### Users

| soundcloud.ts | soundcloud-api-ts | Notes |
|---|---|---|
| `users.get(idOrUrl)` | `sc.users.getUser(id)` | |
| `users.search({ q })` | `sc.search.users(query, pageNumber?, { limit? })` | |
| `users.tracks(idOrUrl)` | `sc.users.getTracks(id, limit?)` | Returns one page |
| `users.playlists(idOrUrl)` | `sc.users.getPlaylists(id, limit?)` | Returns one page |
| `users.likes(idOrUrl, limit?)` | `sc.users.getLikesTracks(id, limit?)` | Returns one page |
| `users.following(idOrUrl, limit?)` | `sc.users.getFollowings(id, limit?)` | Returns one page |
| `users.webProfiles(idOrUrl)` | `sc.users.getWebProfiles(id)` | |
| `users.getAlt(url)`, `users.searchAlt(query)` | — | HTML scraping |

### Playlists

| soundcloud.ts | soundcloud-api-ts | Notes |
|---|---|---|
| `playlists.get(idOrUrl)` | `sc.playlists.getPlaylist(id)` | |
| `playlists.search({ q })` | `sc.search.playlists(query, pageNumber?, { limit? })` | |
| `playlists.fetch(playlist)` | `sc.playlists.getTracks(id, limit?, offset?)` | Returns one page of the playlist's tracks |
| `playlists.getAlt(url)`, `playlists.searchAlt(query)` | — | HTML scraping |

### Comments, streaming and downloads

| soundcloud.ts | soundcloud-api-ts | Notes |
|---|---|---|
| `comments.get(commentId)` | — | No single-comment lookup; list them with `sc.tracks.getComments(trackId)` |
| `util.streamLink(track)` | `sc.tracks.getStreamUrl(id)` or `sc.tracks.getStreams(id)` | `getStreams` returns every available format |
| `util.streamTrack(track)` | — | Fetch the stream URL yourself to get a readable stream |
| `util.download*` | — | Not provided |

```ts
// soundcloud.ts
const readable = await soundcloud.util.streamTrack("artist/track");

// soundcloud-api-ts
const url = await sc.tracks.getStreamUrl(trackId);
const response = await fetch(url);
const readable = response.body; // a web ReadableStream
```

## Things soundcloud.ts did not have

A user token from the OAuth flow unlocks the write and `/me` endpoints:

```ts
const me = await sc.me.getMe();
const likes = await sc.me.getLikesTracks();
await sc.likes.likeTrack(trackId);
await sc.me.follow(userId);
await sc.playlists.create({ title: "New playlist" });
```

`sc.raw` calls any official endpoint that has no wrapper yet. See the [README](../README.md) for the full method list.

## Pagination

`soundcloud.ts` follows `next_href` inside `users.tracks`, `users.playlists`, `users.likes`, `users.following` and `tracks.comments`, and returns everything as one array. `soundcloud-api-ts` returns a single page (`{ collection, next_href }`) unless you ask for more:

```ts
// soundcloud.ts: every track, however many requests that takes
const tracks = await soundcloud.users.tracks(userId);

// soundcloud-api-ts: the same, explicitly
const tracks = await sc.fetchAll(() => sc.users.getTracks(userId));

// or bounded
const first100 = await sc.fetchAll(() => sc.users.getTracks(userId), { maxItems: 100 });

// or one item at a time
for await (const track of sc.paginateItems(() => sc.users.getTracks(userId))) {
  console.log(track.title);
}
```

## Errors

`soundcloud.ts` surfaces failures as whatever the underlying request threw. `soundcloud-api-ts` throws `SoundCloudError`:

```ts
import { SoundCloudError } from "soundcloud-api-ts";

try {
  await sc.tracks.getTrack(trackId);
} catch (err) {
  if (err instanceof SoundCloudError) {
    if (err.isNotFound) { /* 404 */ }
    if (err.isRateLimited) { /* 429, after retries were exhausted */ }
    console.log(err.status, err.errorCode, err.body);
  }
}
```

## Types

Note the capital `C`. The names line up, but the fields inside them follow the official API, not v2.

| soundcloud.ts | soundcloud-api-ts |
|---|---|
| `SoundcloudTrack` | `SoundCloudTrack` |
| `SoundcloudUser` | `SoundCloudUser` |
| `SoundcloudPlaylist` | `SoundCloudPlaylist` |
| `SoundcloudComment` | `SoundCloudComment` |
| `SoundcloudWebProfile` | `SoundCloudWebProfile` |
| `SoundcloudTrackSearch`, `SoundcloudUserSearch`, `SoundcloudPlaylistSearch` | `SoundCloudPaginatedResponse<T>` |
| `SoundcloudTranscoding` | `SoundCloudStreams` (from `getStreams`) |
| — | `SoundCloudToken`, `SoundCloudError` |

## Checklist

1. Get app credentials from SoundCloud.
2. `npm uninstall soundcloud.ts && npm install soundcloud-api-ts`
3. Replace `new Soundcloud()` with `new SoundCloudClient({ clientId, clientSecret })` and set a client-credentials token.
4. Resolve URLs to IDs where you were passing URLs or shorthands.
5. Rename methods using the tables above, and wrap list calls in `sc.fetchAll` where you relied on getting every page.
6. Fix field access where the official response differs from v2.
7. Replace any `util.download*` usage with your own handling of the stream URL.

---

Questions? [Open an issue](https://github.com/twin-paws/soundcloud-api-ts/issues) or see the [full API docs](https://twin-paws.github.io/soundcloud-api-ts/).
