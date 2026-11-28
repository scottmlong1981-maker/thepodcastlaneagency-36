import ShowNotes from './ShowNotes';

/**
 * The homepage Featured Show. Same row as the episodes beneath it (artwork
 * left, text right, platform buttons last) so it keeps the page's rhythm, but
 * it promotes a whole show rather than a single episode: the artwork and the
 * first button open the show's YouTube channel, then Apple Podcasts and
 * Spotify open the show pages.
 */
export default function FeaturedShowRow({ show }) {
  const links = [
    { label: 'YouTube', href: show.youtube },
    { label: 'Apple Podcasts', href: show.apple },
    { label: 'Spotify', href: show.spotify },
  ].filter((link) => link.href);

  return (
    <article className="episode-row episode-row--featured">
      <div className="embed embed--square">
        <a
          className="embed__button"
          href={show.youtube}
          target="_blank"
          rel="noopener noreferrer"
        >
          {/* No play badge: it would sit on the cover's title lettering, and
              the official art is shown exactly as supplied. */}
          <img src={show.artwork} alt={`${show.name} cover art`} loading="eager" />
          <span className="visually-hidden">Watch {show.name} on YouTube</span>
        </a>
      </div>
      <div className="episode-row__body">
        {show.meta && <p className="meta">{show.meta}</p>}
        <h3 className="episode-row__title">{show.name}</h3>
        <ShowNotes text={show.description} id={show.id} />
        <div className="btn-row episode-links">
          {links.map((link) => (
            <a
              key={link.label}
              className="btn"
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}
