import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { UpdateButton } from './update/UpdateButton';
import { initOffline } from './offline/offline';
import './ui/styles.css';

initOffline();

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <UpdateButton />
  </>,
);
