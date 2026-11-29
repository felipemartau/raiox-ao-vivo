import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BackToDeck, insideDeck } from './components/BackToDeck.tsx';
import './index.css';

// Cada tela carrega só o que precisa (o Raio-X do celular nem abre conexão Socket.IO).
const RaioX = lazy(() => import('./pages/RaioX.tsx'));
const Telao = lazy(() => import('./pages/Telao.tsx'));
const Admin = lazy(() => import('./pages/Admin.tsx'));
const Mission = lazy(() => import('./pages/Mission.tsx'));
const MissionScreen = lazy(() => import('./pages/MissionScreen.tsx'));

// Rotas:
//   /          celular: o Raio-X (é para onde o QR do deck aponta)
//   /telao     funil ao vivo em tela cheia (reserva do slide do deck)
//   /admin     apresentador: zera funil e missões
//   /m/1       missão no celular · /m/1/tela nuvem ou votação em tela cheia
function route() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  if (parts.length === 0) return <RaioX />;
  if (parts[0] === 'telao') return <Telao />;
  if (parts[0] === 'admin') return <Admin />;
  if (parts[0] === 'm' && parts[1]) return parts[2] === 'tela' ? <MissionScreen id={parts[1]} /> : <Mission id={parts[1]} />;
  return <RaioX />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<div className="glow-bg h-full" />}>{route()}</Suspense>
    {insideDeck && <BackToDeck />}
  </StrictMode>,
);
