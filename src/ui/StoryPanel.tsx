import { formatDate, type Pikachu } from '../content';

type Props = { pikachu: Pikachu; onClose: () => void; onPrev: () => void; onNext: () => void };

export function StoryPanel({ pikachu, onClose, onPrev, onNext }: Props) {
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
          key={pikachu.slug}
          className="story-video"
          // #t=0.001 makes mobile Safari load and show the first frame instead of a black box.
          src={`/videos/${pikachu.slug}.mp4#t=0.001`}
          controls
          playsInline
          preload="metadata"
          aria-label={`Story video of ${pikachu.name}`}
        >
          {/* Subtitles sit next to the video as <slug>.vtt; the browser ignores the track if the file is missing. */}
          <track kind="subtitles" srcLang="en" label="English" src={`/videos/${pikachu.slug}.vtt`} />
        </video>
      )}
      {pikachu.story.length ? (
        <details key={pikachu.slug} className="story">
          <summary>Read the story</summary>
          {pikachu.story.map((para, i) => <p key={i}>{para}</p>)}
        </details>
      ) : (
        <p className="muted">Story coming soon.</p>
      )}
      <p className="hint">Drag to rotate. Pinch or scroll to zoom.</p>
    </aside>
  );
}
