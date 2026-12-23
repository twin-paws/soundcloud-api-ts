// Client
export { SoundCloudClient } from "./client/SoundCloudClient.js";
export type { SoundCloudClientConfig, TokenOption } from "./client/SoundCloudClient.js";
export { scFetch, scFetchUrl } from "./client/http.js";
export type { RequestOptions, RetryConfig, RetryInfo, SCRequestTelemetry } from "./client/http.js";
export { RawClient } from "./client/raw.js";
export type { RawResponse } from "./client/raw.js";
export type { SoundCloudCache, SoundCloudCacheEntry } from "./client/cache.js";
export { InFlightDeduper } from "./client/dedupe.js";
export { IMPLEMENTED_OPERATIONS, IMPLEMENTED_ROUTES } from "./client/registry.js";

// Errors
export { SoundCloudError, type SoundCloudErrorBody } from "./errors.js";
export { paginate, paginateItems, fetchAll } from "./client/paginate.js";

// Types
export type {
  SoundCloudToken,
  SoundCloudUser,
  SoundCloudMe,
  SoundCloudUploadEligibility,
  SoundCloudLiked,
  SoundCloudQuota,
  SoundCloudSubscription,
  SoundCloudSubscriptionProduct,
  SoundCloudTrack,
  SoundCloudPlaylist,
  SoundCloudSystemPlaylist,
  SoundCloudComment,
  SoundCloudCommentUser,
  SoundCloudStreams,
  SoundCloudWebProfile,
  SoundCloudActivity,
  SoundCloudActivitiesResponse,
  SoundCloudPaginatedResponse,
  SoundCloudConnection,
} from "./types/api.js";

// Auth
export { getClientToken, getUserToken, refreshUserToken, refreshToken, signOut, disconnect, getAuthorizationUrl, generateCodeVerifier, generateCodeChallenge } from "./auth/index.js";
export type { TokenProvider, TokenStore } from "./auth/token-provider.js";

// Users
export { getMe, getUser, getFollowers, getFollowings, getUserTracks, getUserPlaylists, getUserLikesTracks, getUserLikesPlaylists, getUserLikesSystemPlaylists, getUserWebProfiles, getRelatedUsers, getUserRepostsTracks, getUserRepostsPlaylists } from "./users/index.js";

// Tracks
export { getTrack, getTracks, getTrackComments, createTrackComment, getTrackLikes, getTrackReposts, getRelatedTracks, getRelatedTracksPage, getTrackStreams, getTrackStreamUrl, getTrackPreviewUrl, likeTrack, unlikeTrack, updateTrack, uploadTrack, deleteTrack } from "./tracks/index.js";
export { updateTrackStorefront } from "./tracks/index.js";
export type { UpdateTrackParams, UploadTrackParams, RelatedTracksOptions, StorefrontUpdateParams, SoundCloudStorefront, StorefrontType } from "./tracks/index.js";

// Playlists
export { getPlaylist, getSystemPlaylist, getPlaylistTracks, getPlaylistReposts, createPlaylist, updatePlaylist, deletePlaylist } from "./playlists/index.js";
export type { CreatePlaylistParams, UpdatePlaylistParams, SystemPlaylistOptions } from "./playlists/index.js";

// Search
export { searchTracks, searchUsers, searchPlaylists } from "./search/index.js";
export type { SearchQueryOptions } from "./search/index.js";

// Resolve
export { resolveUrl } from "./resolve/index.js";

// Me (authenticated user endpoints)
export { getMeActivities, getMeActivitiesOwn, getMeActivitiesTracks, getMeFeed, getMeFeedTracks, getMeRecentlyPlayedTracks, getMeRepostsTracks, getMeRepostsPlaylists, getMeLikesTracks, getMeLikesPlaylists, getMeLikesSystemPlaylists, getMeFollowings, getMeFollowingsTracks, followUser, unfollowUser, getMeFollowers, getMePlaylists, getMeTracks, getMeConnections } from "./me/index.js";

// Likes (likeTrack/unlikeTrack already exported from tracks)
export { likePlaylist, unlikePlaylist } from "./likes/index.js";

// Reposts
export { repostTrack, unrepostTrack, repostPlaylist, unrepostPlaylist } from "./reposts/index.js";

// Utils
export { getSoundCloudWidgetUrl } from "./utils/index.js";
