const configured = import.meta.env.VITE_API_URL?.replace(/\/$/, '');
const local = typeof window === 'undefined' ? '' : `${window.location.protocol}//${window.location.hostname}:8000`;

export const API_URL = configured || local;
export const WS_URL = `${API_URL.replace(/^http/, 'ws')}/ws`;
