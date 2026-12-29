// Drawn for this site: one thick line, no fills, so the cracks read clearly on top.
const P = {
  gravity: 'M12 3v11m-5-4 5 5 5-5M4 20h16', grip: 'M3 17h18M6 13l3-7 3 7 3-7 3 7', air: 'M3 9h11a3 3 0 1 0-3-3M3 13h16a3 3 0 1 1-3 3M3 17h7a2 2 0 1 1-2 2',
  bounce: 'M3 20c1-9 4-9 6 0 1-6 4-6 5.500 0 1-3.500 3-3.500 4 0', heat: 'M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0ZM12 9v8', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.500 1.500M17.500 17.500 19 19M19 5l-1.500 1.500M6.500 17.500 5 19',
  pull: 'M5 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM19 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM9.500 12h5M12 5v3m0 8v3', spin: 'M20 12a8 8 0 1 1-2.500-5.800M20 3v4h-4', size: 'M4 20V4m0 0 3 3M4 4 1 7M12 20V9M18 20v-6', lake: 'M3 14c3-3 6 3 9 0s6 3 9 0M3 19c3-3 6 3 9 0s6 3 9 0M12 3c3 4 3 6 0 6s-3-2 0-6Z',
  drop: 'M12 3v9m-4-4 4 4 4-4M5 19l4-4 2 2-4 4zM15 20c0-4 2-6 5-6 0 4-1 6-5 6Z', slide: 'M3 19h18M4 14h7v5H4zM14 16h6m-2-2 2 2-2 2', swing: 'M4 4h16M12 4l5 12M14 17l6-2.500M6 14a9 9 0 0 0 5 5', ring: 'M6 17V11a6 6 0 1 1 12 0v6l2 2H4ZM10 21h4',
  pen: 'M4 20l1-5L16 4l4 4L9 19ZM13 7l4 4',
  planet: 'M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM6.500 14.500C3 17 2 18.500 2.500 19.500c1 1.500 6-1 11-5s8.500-8.500 7.500-10c-.700-1-2.500-.300-5 1.300',
  on: 'M4 9v6h4l5 4V5L8 9ZM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11', off: 'M4 9v6h4l5 4V5L8 9ZM17 10l4 4m0-4-4 4', back: 'M4 12a8 8 0 1 0 3-6.200M4 4v4h4', close: 'M5 5l14 14M19 5 5 19', share: 'M12 15V3m-4 4 4-4 4 4M5 12v8h14v-8', go: 'M4 12h15m-6-6 6 6-6 6',
};
export default function Icon({ name, size = 24 }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" aria-hidden="true"><path d={P[name] || P.go} /></svg>;
}
