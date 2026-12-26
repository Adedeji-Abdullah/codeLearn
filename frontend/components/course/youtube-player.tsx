/**
 * Embeds a YouTube video. We receive only a validated 11-character video ID from
 * the API (never a full URL) and build the embed URL ourselves.
 */
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export function YouTubePlayer({ videoId, title }: { videoId: string; title: string }) {
  // Defence in depth: refuse anything that isn't a plain video ID.
  if (!VIDEO_ID.test(videoId)) return null;
  return (
    <div className="video-frame">
      <iframe
        src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        loading="lazy"
      />
    </div>
  );
}

const PLAYLIST_ID = /^[A-Za-z0-9_-]{10,100}$/;

export function YouTubePlaylistPlayer({ playlistId, title }: { playlistId: string; title: string }) {
  if (!PLAYLIST_ID.test(playlistId)) return null;
  return (
    <div className="video-frame">
      <iframe
        src={`https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(playlistId)}`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        loading="lazy"
      />
    </div>
  );
}
