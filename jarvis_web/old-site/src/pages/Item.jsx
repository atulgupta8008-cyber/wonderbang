import { Component, lazy, Suspense, useEffect, useState } from 'react';
import Guess from '../components/Guess.jsx';
import { canUse3D } from '../lib/device.js';

const LABS = {
  feather: lazy(() => import('../labs/Feather.jsx')), doors: lazy(() => import('../labs/Doors.jsx')),
  fold: lazy(() => import('../labs/Fold.jsx')), cannon: lazy(() => import('../labs/Cannon.jsx')),
  pendulum: lazy(() => import('../labs/Pendulum.jsx')), silence: lazy(() => import('../labs/Silence.jsx')),
  jam: lazy(() => import('../labs/Jam.jsx')), birthday: lazy(() => import('../labs/Birthday.jsx')),
};
const NEEDS_3D = new Set(['feather', 'doors', 'cannon', 'pendulum', 'jam']);

class Safe extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p className="controls">The experiment couldn’t load. Refresh the page to try again.</p> : this.props.children; }
}
export function ExperimentPage({ item }) {
  const Play = LABS[item.id];
  const [ok, setOk] = useState(null);
  useEffect(() => { setOk(!NEEDS_3D.has(item.id) || canUse3D({ allowReduced: true })); }, [item.id]);
  return (
    <div className="wrap">
      <Guess item={item}>
        {(unlocked) => unlocked && ok !== null && (
          <section className="stack" style={{ justifyItems: 'stretch' }}>
            <h2>Try it yourself</h2>
            <div className="stage">{ok ? <Safe><Suspense fallback={<div className="view" />}><Play /></Suspense></Safe> : <p className="controls">This experiment needs 3D graphics (WebGL), which this browser doesn’t offer. The explanation below still works.</p>}</div>
          </section>
        )}
      </Guess>
    </div>
  );
}
export const QuestionPage = ({ item }) => <div className="wrap"><Guess item={item} /></div>;
