import { AUTHOR } from '../config';
import { GithubIcon } from './GithubIcon';

/** "Follow me" block, used on the home screen and (compact) in the win modal. */
export function AuthorCard({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <a className="author author--compact" href={AUTHOR.url} target="_blank" rel="noreferrer">
        <GithubIcon size={18} />
        <span>
          Enjoying Rocketdle? Follow <strong>@{AUTHOR.github}</strong> for new modes
        </span>
      </a>
    );
  }
  return (
    <aside className="author">
      <img className="author__avatar" src={AUTHOR.avatar} alt="" width={56} height={56} loading="lazy" />
      <div className="author__text">
        <h2>Made by @{AUTHOR.github}</h2>
        <p>New modes like Silhouette and Boost Sound are on the way. Follow on GitHub to see them first.</p>
      </div>
      <a className="btn btn--github" href={AUTHOR.url} target="_blank" rel="noreferrer">
        <GithubIcon size={18} /> Follow on GitHub
      </a>
    </aside>
  );
}
