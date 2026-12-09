import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect, lazy, Suspense } from 'react';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import WhatsFab from './components/WhatsFab.jsx';
import Home from './pages/Home.jsx';
import Sobre from './pages/Sobre.jsx';
import Consulta from './pages/Consulta.jsx';
import Areas from './pages/Areas.jsx';
import Clinica from './pages/Clinica.jsx';
import { injectSpeedInsights } from '@vercel/speed-insights';

const Publicacoes = lazy(() => import('./pages/Publicacoes.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Conteudos = lazy(() => import('./pages/Conteudos.jsx'));
const Painel = lazy(() => import('./pages/painel.jsx'));
const Especialidade = lazy(() => import('./pages/Especialidades.jsx'));

injectSpeedInsights();

const ALTURA_MENU = 84;

function ScrollManager() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    let tentativas = 0;
    let timer;
    const rola = () => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - ALTURA_MENU;
        window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
      } else if (tentativas++ < 20) {
        timer = setTimeout(rola, 50);
      }
    };
    rola();
    return () => clearTimeout(timer);
  }, [pathname, hash, key]);

  return null;
}

function RastreioCliques() {
  useEffect(() => {
    const onClick = (e) => {
      const link = e.target.closest('a[href]');
      if (!link || typeof window.gtag !== 'function') return;

      const href = link.href;
      let evento = null;
      if (href.includes('wa.me')) evento = 'clique_whatsapp';
      else if (href.includes('doctoralia')) evento = 'clique_doctoralia';
      else if (href.includes('instagram.com')) evento = 'clique_instagram';
      if (!evento) return;

      let origem = 'outro';
      if (link.classList.contains('fab')) origem = 'botao_flutuante';
      else if (link.closest('footer')) origem = 'rodape';
      else if (link.closest('section[id]')) origem = link.closest('section[id]').id;
      else if (link.closest('section')) origem = link.closest('section').className.split(' ')[0];

      window.gtag('event', evento, { origem, pagina: window.location.pathname });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return null;
}

function PaginaInicial() {
  return (
    <main>
      <Home />
      <Sobre />
      <Consulta />
      <Areas />
      <Clinica />
    </main>
  );
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <RastreioCliques />
      <Navbar />
      <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
        <Routes>
          <Route path="/" element={<PaginaInicial />} />
          <Route path="/publicacoes" element={<Publicacoes />} />
          <Route path="/login" element={<Login />} />
          <Route path="/conteudos" element={<Conteudos />} />
          <Route path="/painel" element={<Painel />} />
          <Route path="/especialidades/:id" element={<Especialidade />} />
          <Route path="/especialidades" element={<Navigate to="/#areas" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Footer />
      <WhatsFab />
    </>
  );
}