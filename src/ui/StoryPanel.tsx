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
          src={`/videos/${pikachu.slug}.mp4`}
          controls
          playsInline
          preload="metadata"
          aria-label={`Story video of ${pikachu.name}`}
        >
          {/* Subtitles sit next to the video as <slug>.vtt; the browser ignores the track if the file is missing. */}
          <track kind="subtitles" srcLang="en" label="English" src={`/videos/${pikachu.slug}.vtt`} />
        </video>
      )}
      <div className="story">
        {pikachu.story.length ? (
          pikachu.story.map((para, i) => <p key={i}>{para}</p>)
        ) : (
          <p className="muted">Story coming soon.</p>
        )}
      </div>
      <p className="hint">Drag to rotate. Pinch or scroll to zoom.</p>
    </aside>
  );
}
