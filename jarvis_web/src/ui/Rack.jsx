import { EDITIONS } from '../data/editions.js';
import { Link } from '../lib/router.jsx';

/** Every back issue, laid out like papers on a news-stand. */
export default function Rack({ list = EDITIONS }) {
  return (
    <ul className="rack">
      {list.map((e, i) => (
        <li key={e.id} className={i % 7 === 0 ? 'lead-story' : ''}>
          <Link to={`/what-if/${e.id}`} className="issue">
            <span className="issue-mast">The Daily Bang</span>
            <strong style={{ '--len': e.headline.length }}>{e.headline}</strong>
            <img src={`/photos/${e.id}.webp`} alt="" width="900" height="600" loading={i < 3 ? 'eager' : 'lazy'} />
            <span className="issue-q">{e.q}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
