import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BackToDeck, insideDeck } from './components/BackToDeck.tsx';
import './index.css';

// Cada tela carrega só o que precisa (o celular nem abre conexão Socket.IO).
const Teste = lazy(() => import('./pages/Teste.tsx'));
const RaioX = lazy(() => import('./pages/RaioX.tsx'));
const Telao = lazy(() => import('./pages/Telao.tsx'));
const Admin = lazy(() => import('./pages/Admin.tsx'));
const Mission = lazy(() => import('./pages/Mission.tsx'));
const MissionScreen = lazy(() => import('./pages/MissionScreen.tsx'));

// Rotas:
//   /          celular: o teste A/B (é para onde o QR do deck aponta)
//   /raiox     Raio-X livre, fora do teste
//   /telao     QR e resultado do teste em tela cheia (reserva do deck)
//   /admin     apresentador: fecha, revela e zera o teste; missões
//   /m/1       missão no celular · /m/1/tela nuvem ou votação em tela cheia
function route() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  if (parts.length === 0) return <Teste />;
  if (parts[0] === 'raiox') return <RaioX />;
  if (parts[0] === 'telao') return <Telao />;
  if (parts[0] === 'admin') return <Admin />;
  if (parts[0] === 'm' && parts[1]) return parts[2] === 'tela' ? <MissionScreen id={parts[1]} /> : <Mission id={parts[1]} />;
  return <Teste />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<div className="glow-bg h-full" />}>{route()}</Suspense>
    {insideDeck && <BackToDeck />}
  </StrictMode>,
);
