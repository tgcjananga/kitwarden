import { App } from '@kitwarden/ui';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHttpClient, takeToken } from './http-client.ts';
import './styles.css';

const client = createHttpClient(takeToken());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App client={client} />
  </StrictMode>,
);
