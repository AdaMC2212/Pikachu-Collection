import { useState } from 'react';
import { formatDate, type Pikachu } from '../content';

// A Story may place pictures with @image1, @image2, ... (files in public/story-images/<slug>/imageN.jpg).
// "@show this pikachu" and "(insert ... video)" are cues for the Story Video only and are not shown.
const MARKER = /(@image\d+|@show this pikachu|\(insert [^)]*video\))/g;

function StoryImage({ slug, n }: { slug: string; n: string }) {
  const [large, setLarge] = useState(false);
  return (
    <button
      type="button"
      className={large ? 'story-image large' : 'story-image'}
      onClick={() => setLarge(!large)}
      aria-label={large ? `Shrink picture ${n}` : `Enlarge picture ${n}`}
    >
      <img src={`/story-images/${slug}/image${n}.jpg`} alt={`Picture ${n} from the story`} loading="lazy" />
    </button>
  );
}

function StoryText({ slug, text }: { slug: string; text: string }) {
  return (
    <>
      {text.split(MARKER).map((part, i) => {
        const m = part.match(/^@image(\d+)$/);
        if (m) return <StoryImage key={i} slug={slug} n={m[1]} />;
        if (part === '@show this pikachu' || /^\(insert [^)]*video\)$/.test(part)) return null;
        return part;
      })}
    </>
  );
}

type Props = { pikachu: Pikachu; onClose: () => void; onPrev: () => void; onNext: () => void };

export function StoryPanel({ pikachu, onClose, onPrev, onNext }: Props) {
  const [failedVideo, setFailedVideo] = useState(''); // slug whose video failed to load in the page
  return (
    <aside className="panel" aria-label={`Story of ${pikachu.name}`}>
      <div className="panel-bar">
        <button onClick={onClose}>← Cabinet</button>
        <span>
          <button onClick={onPrev} aria-label="Previous Pikachu">‹</button>
          <button onClick={onNext} aria-label="Next Pikachu">›</button>
        </span>
      </div>
      <h2>{pikachu.name}</h2>
      {(pikachu.dateBought || pikachu.placeAcquired || pikachu.buyer) && (
        <p className="badges">
          {pikachu.dateBought && <span>{formatDate(pikachu.dateBought)}</span>}
          {pikachu.placeAcquired && <span>{pikachu.placeAcquired}</span>}
          {pikachu.buyer && <span>Bought by {pikachu.buyer}</span>}
        </p>
      )}
      {pikachu.hasVideo && (
        <video
          key={`video-${pikachu.slug}`}
          className="story-video"
          src={`/videos/${pikachu.slug}.mp4`}
          // Poster + preload="none": iPhone Safari failed to load the video in the background, so it only loads on tap.
          poster={`/videos/${pikachu.slug}.jpg`}
          controls
          playsInline
          preload="none"
          onError={() => setFailedVideo(pikachu.slug)}
          aria-label={`Story video of ${pikachu.name}`}
        >
          {/* Subtitles sit next to the video as <slug>.vtt; the browser ignores the track if the file is missing. */}
          <track kind="subtitles" srcLang="en" label="English" src={`/videos/${pikachu.slug}.vtt`} />
        </video>
      )}
      {failedVideo === pikachu.slug && (
        <p className="muted">
          The video would not play here. <a href={`/videos/${pikachu.slug}.mp4`}>Open it directly</a>.
        </p>
      )}
      {pikachu.story.length ? (
        <details key={`story-${pikachu.slug}`} className="story">
          <summary>Read the story</summary>
          {pikachu.story.map((para, i) => (
            <p key={i}>
              <StoryText slug={pikachu.slug} text={para} />
            </p>
          ))}
        </details>
      ) : (
        <p className="muted">Story coming soon.</p>
      )}
      <p className="hint">Drag to rotate. Pinch or scroll to zoom.</p>
    </aside>
  );
}
