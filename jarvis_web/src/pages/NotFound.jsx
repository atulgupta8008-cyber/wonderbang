import { Link } from '../lib/router.jsx';

export default function NotFound() {
  return <div className="page f-blue"><h1 className="big">This page floated off.</h1><p className="lede">Somebody must have switched gravity off. There’s nothing at this address.</p><div className="row"><Link to="/" className="btn">Back to the start</Link><Link to="/what-if" className="btn plain">Read the papers</Link></div></div>;
}
