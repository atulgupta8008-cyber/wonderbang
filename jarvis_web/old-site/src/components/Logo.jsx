import { BRAND } from '../brand.js';

/** The mark: "?" and "!" sharing one dot. */
export function Mark({ size = 32, hook = '#FF8AC4', bang = '#FFE14D' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M13 25a19 19 0 1 1 27.500 17L32 46" fill="none" stroke={hook} strokeWidth="10" />
      <path d="M26 14h12l-2.500 29h-7z" fill={bang} />
      <rect x="27" y="49" width="10" height="10" fill={bang} />
    </svg>
  );
}
export default function Logo() {
  return <span className="logo"><Mark size={34} /><span>{BRAND}</span></span>;
}
