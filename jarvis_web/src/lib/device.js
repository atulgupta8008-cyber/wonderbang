/** 3D is skipped for people who asked for less motion and for devices without WebGL. */
export function canUse3D({ allowReduced = false } = {}) {
  if (!allowReduced && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; }
}
