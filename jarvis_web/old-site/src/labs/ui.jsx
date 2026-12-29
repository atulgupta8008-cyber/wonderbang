import { useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Lights } from '../three/parts.jsx';

/** Moves the camera back on narrow screens until `width` scene units fit across. */
function Fit({ width, z }) {
  const { camera, size } = useThree();
  useEffect(() => { camera.position.z = Math.max(z, width / (2 * Math.tan((camera.fov * Math.PI) / 360) * (size.width / size.height))); }, [camera, size, width, z]);
  return null;
}
export const View3D = ({ children, note, label, width, camera = { fov: 35, position: [0, 0.6, 9] } }) => (
  <div className="view" role="img" aria-label={label}>
    <Canvas flat dpr={[1, 1.75]} camera={camera}><Lights />{width && <Fit width={width} z={camera.position[2]} />}{children}</Canvas>
    {note && <p className="note">{note}</p>}
  </div>
);
export const Slider = ({ label, value, onChange, show = value, ...rest }) => (
  <label className="control"><span>{label}: <output>{show}</output></span><input type="range" value={value} onChange={(e) => onChange(Number(e.target.value))} {...rest} /></label>
);
export const Choice = ({ label, value, onChange, options }) => (
  <div className="control" role="group" aria-label={label}><span>{label}</span><div className="seg">{options.map(([v, t]) => <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}</div></div>
);
export const Reads = ({ items }) => <dl className="reads" aria-live="polite">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
