/**
 * YouTube helpers.
 *
 * Admins paste any YouTube link for a lesson. We extract just the 11-character
 * video ID and store THAT, never the raw URL. The frontend then builds the embed
 * URL itself (https://www.youtube-nocookie.com/embed/<id>).
 *
 * SECURITY: because we only ever store a validated ID, nobody can sneak a link to
 * some other (malicious) website into the lesson player's <iframe>.
 */

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const PLAYLIST_ID_PATTERN = /^[A-Za-z0-9_-]{10,100}$/;
const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "youtu.be",
]);

/** Returns the playlist ID from a YouTube playlist URL (or a bare playlist ID). */
export function extractYouTubePlaylistId(input: string): string | null {
  const value = input.trim();
  if (PLAYLIST_ID_PATTERN.test(value)) return value;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if ((url.protocol !== "https:" && url.protocol !== "http:") || !YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) {
    return null;
  }

  const playlistId = url.searchParams.get("list");
  return playlistId && PLAYLIST_ID_PATTERN.test(playlistId) ? playlistId : null;
}

/**
 * Returns the video ID for any common YouTube link format, or null if the input
 * is not a YouTube video link.
 *
 *   https://www.youtube.com/watch?v=dQw4w9WgXcQ   -> "dQw4w9WgXcQ"
 *   https://youtu.be/dQw4w9WgXcQ?t=42             -> "dQw4w9WgXcQ"
 *   https://www.youtube.com/embed/dQw4w9WgXcQ     -> "dQw4w9WgXcQ"
 *   https://www.youtube.com/shorts/dQw4w9WgXcQ    -> "dQw4w9WgXcQ"
 *   dQw4w9WgXcQ                                    -> "dQw4w9WgXcQ"
 */
export function extractYouTubeId(input: string): string | null {
  const value = input.trim();
  if (VIDEO_ID_PATTERN.test(value)) return value;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null;

  let candidate: string | null | undefined;
  if (url.hostname.toLowerCase() === "youtu.be") {
    candidate = url.pathname.split("/")[1];
  } else if (url.pathname === "/watch") {
    candidate = url.searchParams.get("v");
  } else {
    // /embed/<id>, /shorts/<id>, /live/<id>, /v/<id>
    const [, kind, id] = url.pathname.split("/");
    if (kind && ["embed", "shorts", "live", "v"].includes(kind)) candidate = id;
  }

  return candidate && VIDEO_ID_PATTERN.test(candidate) ? candidate : null;
}
