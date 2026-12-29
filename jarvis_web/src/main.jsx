import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './styles/app.css';
import './styles/play.css';
import './styles/landing.css';
import App from './App.jsx';

const root = document.getElementById('root');
const app = <StrictMode><App /></StrictMode>;
// Built pages arrive with their content already in place; in development the root is empty.
if (root.firstElementChild) hydrateRoot(root, app); else createRoot(root).render(app);
