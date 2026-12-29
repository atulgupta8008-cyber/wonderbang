import { useEffect, useRef, useState } from 'react';
import { combined } from '../lib/physics.js';
import { Reads, Slider } from './ui.jsx';

const HZ = 220;
export default function SilenceLab() {
  const [late, setLate] = useState(0); // how late the second wave is, in % of one full wave
  const [on, setOn] = useState(false);
  const canvas = useRef(), audio = useRef(null), lateRef = useRef(0);
  lateRef.current = late;
  const phase = (late / 100) * 2 * Math.PI;
  const loud = combined(phase) / 2;

  useEffect(() => {
    const c = canvas.current, g = c.getContext('2d');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let id;
    const draw = (ms) => {
      const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, window.devicePixelRatio);
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const t = calm ? 0 : ms / 500, p = (lateRef.current / 100) * 2 * Math.PI, k = (2 * Math.PI * 3) / Math.max(w, 700);
      const wave = (y, amp, f, color, name, width) => {
        g.beginPath();
        for (let x = 0; x <= w; x += 3) g.lineTo(x, y - amp * f(x * k * 1.2 - t));
        g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.stroke();
        g.fillStyle = '#12103f'; g.font = '600 16px "Hanken Grotesk Variable", sans-serif'; g.fillText(name, 20, y - h * 0.105);
      };
      wave(h * 0.17, h * 0.07, (x) => Math.sin(x), '#2323e6', 'Sound one', 5);
      wave(h * 0.42, h * 0.07, (x) => Math.sin(x - p), '#c2186a', 'Sound two', 5);
      wave(h * 0.76, h * 0.07, (x) => Math.sin(x) + Math.sin(x - p), '#12103f', 'What you hear', 9);
      if (!calm) id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [late]);

  // Real audio: one tone goes straight to the speaker, a copy goes through a delay, and the air adds them up.
  useEffect(() => { const a = audio.current; if (a) a.delay.delayTime.setTargetAtTime(late / 100 / HZ, a.ctx.currentTime, 0.02); }, [late]);
  const stop = () => { const a = audio.current; if (!a) return; audio.current = null; a.out.gain.setTargetAtTime(0, a.ctx.currentTime, 0.03); setTimeout(() => a.ctx.close(), 200); };
  useEffect(() => stop, []);
  const toggle = () => {
    if (on) { stop(); setOn(false); return; }
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator(), delay = ctx.createDelay(0.1), out = ctx.createGain();
    osc.frequency.value = HZ; delay.delayTime.value = late / 100 / HZ; out.gain.value = 0;
    osc.connect(out); osc.connect(delay); delay.connect(out); out.connect(ctx.destination);
    osc.start(); out.gain.setTargetAtTime(0.09, ctx.currentTime, 0.05);
    audio.current = { ctx, delay, out }; setOn(true);
  };
  return (
    <>
      <div className="view"><canvas ref={canvas} role="img" aria-label={`Two sound waves and their sum, which is ${Math.round(loud * 100)}% of full strength`} /></div>
      <div className="controls">
        <Slider label="Second sound is late by" value={late} min={0} max={100} step={1} onChange={setLate} show={`${late}% of a wave`} />
        <button className="btn" onClick={toggle}>{on ? 'Stop the sound' : 'Turn on the sound'}</button>
      </div>
      <Reads items={[['Combined strength', loud < 0.005 ? 'Silence' : `${Math.round(loud * 100)}%`], ['Tip', on ? 'Slide to 50% and listen' : 'Keep the volume low at first']]} />
    </>
  );
}
