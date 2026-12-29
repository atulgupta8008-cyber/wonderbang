import { editionById } from '../data/editions.js';
import { Link } from '../lib/router.jsx';
import { useShare } from '../lib/share.js';
import { Sheet } from '../ui/Paper.jsx';
import Rack from '../ui/Rack.jsx';
import Icon from '../ui/icons.jsx';

export function Archive() {
  return (
    <div className="page f-lilac">
      <h1 className="big">Everything that has ever gone wrong here.</h1>
      <p className="lede">The Daily Bang has covered every disaster in town. Pick a front page to read the true story behind it, or do it all over again.</p>
      <Rack />
    </div>
  );
}
export function Issue({ e }) {
  const [share, shared] = useShare();
  return (
    <div className="page desk">
      <Sheet e={e} photo={`/photos/${e.id}.webp`} level="h1">
        <footer className="paper-foot">
          <div className="row"><Link to={`/town?break=${e.id}`} className="btn dark">Do this to the town<Icon name="go" /></Link><button className="btn plain" onClick={() => share(`“${e.headline}.” ${e.q}`, `${window.location.origin}/what-if/${e.id}`)}><Icon name="share" />Share</button></div>
          <p role="status">{shared}</p>
          <div className="next"><h2>Read next</h2>{e.next.map((id) => <Link key={id} className="btn" to={`/what-if/${id}`}>{editionById[id].q}</Link>)}</div>
        </footer>
      </Sheet>
    </div>
  );
}
