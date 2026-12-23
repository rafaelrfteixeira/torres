import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom';
import ClientPortal from './pages/ClientPortal';
import ChecklistForm from './components/ChecklistForm';
import TenantLayout from './components/TenantLayout';
import ShoppingSelection from './pages/ShoppingSelection';
import DashboardSDAI from './pages/DashboardSDAI';
import DashboardBMS from './pages/DashboardBMS';
import FormBMS from './pages/FormBMS';
import ComingSoon from './pages/ComingSoon';
import Cadastros from './pages/Cadastros';
import InspecaoLojas from './pages/InspecaoLojas';
import PreventivasAreaComum from './pages/PreventivasAreaComum';
import CorretivasOcorrencias from './pages/CorretivasOcorrencias';
import Relatorios from './pages/Relatorios';
import DashboardPreventivas from './pages/DashboardPreventivas';
import DashboardPreventivasBMS from './pages/DashboardPreventivasBMS';
import DashboardPreventivasSCA from './pages/DashboardPreventivasSCA';
import DashboardPreventivasCFTV from './pages/DashboardPreventivasCFTV';
import DashboardPreventivasHibrido from './pages/DashboardPreventivasHibrido';
import OfflineBanner from './components/OfflineBanner';
import InstallPWA from './components/InstallPWA';
import { db } from './services/db';
import { getMenuConfig } from './config/clientMenuConfig';

/**
 * TenantRedirect — Redireciona para a primeira rota disponível do tenant.
 * Necessário pois cada tenant pode ter sistemas diferentes (ex: Aracaju só tem BMS).
 */
function TenantRedirect() {
  const { tenant } = useParams();
  const menus = getMenuConfig(tenant);
  const activeSubmenu = menus.length > 0 && menus[0].submenus ? menus[0].submenus.find((s) => !s.comingSoon) : null;
  const firstRoute = activeSubmenu
    ? activeSubmenu.route
    : (menus.length > 0 && menus[0].submenus.length > 0 ? menus[0].submenus[0].route : `/${tenant}`);
  // Use relative route for nested redirect
  const relativePath = firstRoute.replace(`/${tenant}/`, '');
  return <Navigate to={relativePath} replace />;
}

/**
 * Componente que garante que a funcionalidade só está ativa para tenants habilitados.
 * Caso contrário, renderiza a tela "Em Breve".
 */
const TENANTS_WITH_PREVENTIVAS = ['salvador-norte', 'empresarial-rui-barbosa', 'shopping-guararapes', 'empresarial-cicero-dias', 'empresarial-kronos', 'riomar-kennedy', 'jcpm-trade-center', 'beach-class', 'shopping-recife', 'plaza-shopping-recife', 'riomar-recife', 'teatro-riomar-recife', 'siemens', 'ecourbis', 'radisson-vila-olimpia', 'white-martins-cubatao', 'sandoz', 'gran-tower-shopping'];
function ActivePreventivasRoute({ children }) {
  const { tenant } = useParams();
  return TENANTS_WITH_PREVENTIVAS.includes(tenant) ? children : <ComingSoon />;
}

const TENANTS_WITH_PREVENTIVAS_BMS = ['riomar-kennedy', 'riomar-recife', 'riomar-aracaju', 'jcpm-trade-center', 'shopping-guararapes', 'salvador-norte', 'ecourbis', 'moinho-recife', 'janssen'];
function ActivePreventivasBMSRoute({ children }) {
  const { tenant } = useParams();
  return TENANTS_WITH_PREVENTIVAS_BMS.includes(tenant) ? children : <ComingSoon />;
}

const TENANTS_WITH_PREVENTIVAS_SCA = ['riomar-recife', 'ecourbis'];
function ActivePreventivasSCARoute({ children }) {
  const { tenant } = useParams();
  return TENANTS_WITH_PREVENTIVAS_SCA.includes(tenant) ? children : <ComingSoon />;
}

const TENANTS_WITH_PREVENTIVAS_CFTV = ['ecourbis'];
function ActivePreventivasCFTVRoute({ children }) {
  const { tenant } = useParams();
  return TENANTS_WITH_PREVENTIVAS_CFTV.includes(tenant) ? children : <ComingSoon />;
}

const TENANTS_WITH_PREVENTIVAS_BMS_SCA_CFTV = ['empresarial-cicero-dias'];
function ActivePreventivasBMSSCACFTVRoute({ children }) {
  const { tenant } = useParams();
  return TENANTS_WITH_PREVENTIVAS_BMS_SCA_CFTV.includes(tenant) ? children : <ComingSoon />;
}

const TENANTS_WITH_CORRETIVAS = ['salvador-norte', 'empresarial-rui-barbosa', 'shopping-guararapes', 'empresarial-cicero-dias', 'empresarial-kronos', 'plaza-shopping-recife', 'riomar-kennedy', 'riomar-recife', 'shopping-recife', 'jcpm-trade-center', 'beach-class', 'riomar-aracaju', 'teatro-riomar-recife', 'siemens', 'ecourbis', 'radisson-vila-olimpia', 'white-martins-cubatao', 'sandoz', 'moinho-recife', 'gran-tower-shopping', 'park-embu-ii', 'tv-globo-sp', 'janssen'];
function ActiveCorretivasRoute({ children }) {
  const { tenant } = useParams();
  return TENANTS_WITH_CORRETIVAS.includes(tenant) ? children : <ComingSoon />;
}

function ActiveReportsRoute({ children }) {
  const { tenant } = useParams();
  const hasAccess = TENANTS_WITH_PREVENTIVAS.includes(tenant) || TENANTS_WITH_CORRETIVAS.includes(tenant) || TENANTS_WITH_PREVENTIVAS_BMS.includes(tenant) || TENANTS_WITH_PREVENTIVAS_SCA.includes(tenant) || TENANTS_WITH_PREVENTIVAS_CFTV.includes(tenant) || TENANTS_WITH_PREVENTIVAS_BMS_SCA_CFTV.includes(tenant);
  return hasAccess ? children : <ComingSoon />;
}

/**
 * Guard genérico: renderiza ComingSoon para tenants na lista `blocked`.
 * Demais tenants renderizam o conteúdo normalmente.
 */
function ComingSoonForTenants({ blocked = [], children }) {
  const { tenant } = useParams();
  return blocked.includes(tenant) ? <ComingSoon /> : children;
}

function App() {
  const location = useLocation();
  const isPublicPortal = location.pathname.startsWith('/portal/');

  const [user, setUser] = useState(null);
  const [allowedShoppings, setAllowedShoppings] = useState([]);
  const [shoppingsMetadata, setShoppingsMetadata] = useState([]);
  const [isLoading, setIsLoading] = useState(!isPublicPortal);

  useEffect(() => {
    if (isPublicPortal) {
      return;
    }

    // Verifica se o usuário já está autenticado (online com fallback offline)
    const checkAuth = async () => {
      // 1. Se o navegador estiver online, consulta o backend diretamente
      if (navigator.onLine) {
        try {
          const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
          const response = await fetch(`${API_URL}/auth/profile`, {
            credentials: 'include', // Envia os cookies de sessão
          });

          if (response.ok) {
            const result = await response.json();
            if (result.success && result.data?.isAuthenticated) {
              setUser(result.data.user);
              setAllowedShoppings(result.data.allowedShoppings || []);
              setShoppingsMetadata(result.data.shoppingsMetadata || []);

              // Salva no cache do Dexie e localStorage para uso em campo (offline)
              await db.setCachedData('auth_session', result.data);
              localStorage.setItem('auth_session', JSON.stringify(result.data));
              setIsLoading(false);
              return;
            }
          }

          // Se o servidor respondeu com 401/403 ou não autenticado:
          if (response.status === 401 || response.status === 403 || !response.ok) {
            console.log('🔒 Sessão não autenticada no servidor (HTTP ' + response.status + '). Apresentando tela de login.');
            await db.removeCachedData('auth_session');
            localStorage.removeItem('auth_session');
            setUser(null);
            setIsLoading(false);
            return;
          }
        } catch (error) {
          console.warn('⚠️ Falha ao contactar servidor de auth, verificando modo offline...', error);
        }
      }

      // 2. Fallback offline: SOMENTE utilizado se o dispositivo estiver desconectado da internet
      if (!navigator.onLine) {
        try {
          const cached = (await db.getCachedData('auth_session')) ||
                         JSON.parse(localStorage.getItem('auth_session') || 'null');

          if (cached && cached.isAuthenticated && cached.user) {
            console.log('📱 Sessão de usuário restaurada do cache offline (sem internet)');
            setUser(cached.user);
            setAllowedShoppings(cached.allowedShoppings || []);
            setShoppingsMetadata(cached.shoppingsMetadata || []);
          } else {
            setUser(null);
          }
        } catch (cacheErr) {
          console.error('Erro ao recuperar sessão offline:', cacheErr);
          setUser(null);
        }
      } else {
        setUser(null);
      }

      setIsLoading(false);
    };

    checkAuth();
  }, [isPublicPortal]);

  // --- PORTAL PÚBLICO DO CLIENTE (SEM LOGIN E SEM ACESSO AO RESTANTE DO APP) ---
  if (isPublicPortal) {
    return (
      <Routes>
        <Route path="/portal/:token" element={<ClientPortal />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  const loginUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/auth/signin`;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  // --- TELA DE LOGIN ---
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4">
        <OfflineBanner />
        <div className="flex-1 flex items-center justify-center">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center space-y-6">
            <div className="flex flex-col items-center justify-center mb-6">
              <img src="/logo.png" alt="Torres Cx" className="h-20 object-contain drop-shadow-sm" />
            </div>
            <div className="pt-4">
              <a
                href={loginUrl}
                className="w-full flex items-center justify-center gap-3 px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl transition-colors shadow-lg"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M11.4 24H0V12.6h11.4V24zM24 24H12.6V12.6H24V24zM11.4 11.4H0V0h11.4v11.4zm12.6 0H12.6V0H24v11.4z" />
                </svg>
                Entrar com Microsoft 365
              </a>
              <p className="text-xs text-slate-400 mt-4">
                Acesso restrito a colaboradores autorizados.
              </p>
            </div>
          </div>
        </div>
        <InstallPWA />
      </div>
    );
  }

  // --- NAVEGAÇÃO E ROTAS ---
  return (
    <>
      <OfflineBanner />
      <Routes>
        {/* Seleção de cliente — sem sidebar */}
        <Route path="/" element={
          <>
            {/* Topbar simplificada para a seleção de clientes */}
            <div className="bg-slate-900 border-b border-brand-800 px-6 py-3 text-white flex justify-between items-center sticky top-0 z-40 shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-700 flex items-center justify-center font-bold text-sm">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <span className="text-sm font-medium hidden sm:inline-block">
                  Olá, <span className="text-brand-300">{user.name}</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.dispatchEvent(new Event('open_pwa_install'))}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-600/30 hover:bg-brand-600/50 text-brand-200 border border-brand-500/40 rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-sm"
                  title="Instalar Torres CX no seu dispositivo"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span className="hidden sm:inline">Instalar App</span>
                  <span className="sm:hidden">App</span>
                </button>

                <a
                  href={`${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/auth/signout`}
                  className="text-sm text-slate-300 hover:text-white flex items-center gap-2 transition-colors px-3 py-1.5 rounded-lg hover:bg-slate-800"
                >
                  Sair
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                </a>
              </div>
            </div>
            <ShoppingSelection
              allowedShoppings={allowedShoppings}
              shoppingsMetadata={shoppingsMetadata}
            />
          </>
        } />

        {/* Rotas com sidebar — Layout do tenant */}
        <Route path="/:tenant" element={<TenantLayout user={user} shoppingsMetadata={shoppingsMetadata} />}>
          {/* Redirect da raiz do tenant para o primeiro submenu */}
          <Route index element={<TenantRedirect />} />

          {/* ===== CORRETIVAS (Standalone) ===== */}
          <Route path="corretivas" element={
            <ActiveCorretivasRoute>
              <CorretivasOcorrencias user={user} shoppingsMetadata={shoppingsMetadata} />
            </ActiveCorretivasRoute>
          } />
          <Route path="corretivas/relatorios" element={
            <ActiveReportsRoute>
              <Relatorios shoppingsMetadata={shoppingsMetadata} />
            </ActiveReportsRoute>
          } />
          <Route path="corretivas/cadastros" element={
            <ActiveCorretivasRoute>
              <Cadastros shoppingsMetadata={shoppingsMetadata} />
            </ActiveCorretivasRoute>
          } />

          {/* ===== SDAI ===== */}
          <Route path="sdai/inspecao-lojas" element={
            <ComingSoonForTenants blocked={['salvador-norte', 'jcpm-trade-center', 'beach-class', 'teatro-riomar-recife', 'siemens', 'ecourbis', 'radisson-vila-olimpia', 'white-martins-cubatao', 'sandoz', 'moinho-recife', 'park-embu-ii', 'tv-globo-sp', 'janssen']}>
              <ChecklistForm user={user} shoppingsMetadata={shoppingsMetadata} />
            </ComingSoonForTenants>
          } />
          <Route path="sdai/novo" element={
            <ComingSoonForTenants blocked={['salvador-norte', 'jcpm-trade-center', 'beach-class', 'teatro-riomar-recife', 'siemens', 'ecourbis', 'radisson-vila-olimpia', 'white-martins-cubatao', 'sandoz', 'moinho-recife', 'park-embu-ii', 'tv-globo-sp', 'janssen']}>
              <ChecklistForm user={user} shoppingsMetadata={shoppingsMetadata} />
            </ComingSoonForTenants>
          } />
          <Route path="sdai/dashboard" element={
            <ComingSoonForTenants blocked={['salvador-norte', 'jcpm-trade-center', 'beach-class', 'teatro-riomar-recife', 'siemens', 'ecourbis', 'radisson-vila-olimpia', 'white-martins-cubatao', 'sandoz', 'moinho-recife', 'park-embu-ii', 'tv-globo-sp', 'janssen']}>
              <DashboardSDAI user={user} shoppingsMetadata={shoppingsMetadata} />
            </ComingSoonForTenants>
          } />
          <Route path="sdai/preventivas/dashboard" element={
            <ActivePreventivasRoute>
              <DashboardPreventivas user={user} shoppingsMetadata={shoppingsMetadata} />
            </ActivePreventivasRoute>
          } />
          <Route path="sdai/preventivas/area-comum" element={
            <ActivePreventivasRoute>
              <PreventivasAreaComum user={user} shoppingsMetadata={shoppingsMetadata} />
            </ActivePreventivasRoute>
          } />
          <Route path="sdai/corretivas" element={
            <ActiveCorretivasRoute>
              <CorretivasOcorrencias user={user} shoppingsMetadata={shoppingsMetadata} />
            </ActiveCorretivasRoute>
          } />
          <Route path="sdai/relatorios" element={
            <ActiveReportsRoute>
              <Relatorios shoppingsMetadata={shoppingsMetadata} />
            </ActiveReportsRoute>
          } />
          <Route path="sdai/cadastros" element={<Cadastros shoppingsMetadata={shoppingsMetadata} />} />

          {/* ===== BMS ===== */}
          <Route path="bms/inspecao-lojas" element={
            <ComingSoonForTenants blocked={['empresarial-cicero-dias', 'jcpm-trade-center', 'siemens', 'ecourbis', 'moinho-recife', 'gran-tower-shopping', 'park-embu-ii', 'tv-globo-sp', 'janssen']}>
              <FormBMS user={user} shoppingsMetadata={shoppingsMetadata} />
            </ComingSoonForTenants>
          } />
          <Route path="bms/novo" element={
            <ComingSoonForTenants blocked={['empresarial-cicero-dias', 'jcpm-trade-center', 'siemens', 'ecourbis', 'moinho-recife', 'gran-tower-shopping', 'park-embu-ii', 'tv-globo-sp', 'janssen']}>
              <FormBMS user={user} shoppingsMetadata={shoppingsMetadata} />
            </ComingSoonForTenants>
          } />
          <Route path="bms/dashboard" element={
            <ComingSoonForTenants blocked={['empresarial-cicero-dias', 'jcpm-trade-center', 'siemens', 'ecourbis', 'moinho-recife', 'gran-tower-shopping', 'park-embu-ii', 'tv-globo-sp', 'janssen']}>
              <DashboardBMS user={user} shoppingsMetadata={shoppingsMetadata} />
            </ComingSoonForTenants>
          } />
          <Route path="bms/preventivas/dashboard" element={
            <ActivePreventivasBMSRoute>
              <DashboardPreventivasBMS user={user} shoppingsMetadata={shoppingsMetadata} />
            </ActivePreventivasBMSRoute>
          } />
          <Route path="bms/preventivas/area-comum" element={
            <ActivePreventivasBMSRoute>
              <PreventivasAreaComum user={user} shoppingsMetadata={shoppingsMetadata} sistema="bms" />
            </ActivePreventivasBMSRoute>
          } />
          <Route path="bms/corretivas" element={
            <ComingSoonForTenants blocked={['siemens']}>
              <ActiveCorretivasRoute>
                <CorretivasOcorrencias user={user} shoppingsMetadata={shoppingsMetadata} />
              </ActiveCorretivasRoute>
            </ComingSoonForTenants>
          } />
          <Route path="bms/relatorios" element={
            <ComingSoonForTenants blocked={['siemens']}>
              <ActiveReportsRoute>
                <Relatorios shoppingsMetadata={shoppingsMetadata} />
              </ActiveReportsRoute>
            </ComingSoonForTenants>
          } />
          <Route path="bms/cadastros" element={

            <ComingSoonForTenants blocked={['empresarial-cicero-dias', 'siemens']}>
              <Cadastros shoppingsMetadata={shoppingsMetadata} />
            </ComingSoonForTenants>
          } />

          {/* ===== SCA ===== */}
          <Route path="sca/preventivas/dashboard" element={
            <ActivePreventivasSCARoute>
              <DashboardPreventivasSCA user={user} shoppingsMetadata={shoppingsMetadata} />
            </ActivePreventivasSCARoute>
          } />
          <Route path="sca/preventivas/area-comum" element={
            <ActivePreventivasSCARoute>
              <PreventivasAreaComum user={user} shoppingsMetadata={shoppingsMetadata} sistema="sca" />
            </ActivePreventivasSCARoute>
          } />
          <Route path="sca/preventivas" element={
            <ActivePreventivasSCARoute>
              <PreventivasAreaComum user={user} shoppingsMetadata={shoppingsMetadata} sistema="sca" />
            </ActivePreventivasSCARoute>
          } />
          <Route path="sca/corretivas" element={
            <ActiveCorretivasRoute>
              <CorretivasOcorrencias user={user} shoppingsMetadata={shoppingsMetadata} />
            </ActiveCorretivasRoute>
          } />
          <Route path="sca/relatorios" element={
            <ActiveReportsRoute>
              <Relatorios shoppingsMetadata={shoppingsMetadata} />
            </ActiveReportsRoute>
          } />
          <Route path="sca/cadastros" element={
            <ComingSoonForTenants blocked={['empresarial-cicero-dias']}>
              <Cadastros shoppingsMetadata={shoppingsMetadata} />
            </ComingSoonForTenants>
          } />

          {/* ===== CFTV ===== */}
          <Route path="cftv/preventivas/dashboard" element={
            <ActivePreventivasCFTVRoute>
              <DashboardPreventivasCFTV user={user} shoppingsMetadata={shoppingsMetadata} />
            </ActivePreventivasCFTVRoute>
          } />
          <Route path="cftv/preventivas/area-comum" element={
            <ActivePreventivasCFTVRoute>
              <PreventivasAreaComum user={user} shoppingsMetadata={shoppingsMetadata} sistema="cftv" />
            </ActivePreventivasCFTVRoute>
          } />
          <Route path="cftv/preventivas" element={
            <ActivePreventivasCFTVRoute>
              <PreventivasAreaComum user={user} shoppingsMetadata={shoppingsMetadata} sistema="cftv" />
            </ActivePreventivasCFTVRoute>
          } />
          <Route path="cftv/corretivas" element={
            <ComingSoonForTenants blocked={['empresarial-cicero-dias']}>
              <ActiveCorretivasRoute>
                <CorretivasOcorrencias user={user} shoppingsMetadata={shoppingsMetadata} />
              </ActiveCorretivasRoute>
            </ComingSoonForTenants>
          } />
          <Route path="cftv/relatorios" element={
            <ComingSoonForTenants blocked={['empresarial-cicero-dias']}>
              <ActiveReportsRoute>
                <Relatorios shoppingsMetadata={shoppingsMetadata} />
              </ActiveReportsRoute>
            </ComingSoonForTenants>
          } />
          <Route path="cftv/cadastros" element={
            <ComingSoonForTenants blocked={['empresarial-cicero-dias']}>
              <Cadastros shoppingsMetadata={shoppingsMetadata} />
            </ComingSoonForTenants>
          } />

          {/* ===== HÍBRIDO: BMS / SCA / CFTV ===== */}
          <Route path="bms-sca-cftv/preventivas/dashboard" element={
            <ActivePreventivasBMSSCACFTVRoute>
              <DashboardPreventivasHibrido user={user} shoppingsMetadata={shoppingsMetadata} />
            </ActivePreventivasBMSSCACFTVRoute>
          } />
          <Route path="bms-sca-cftv/preventivas/area-comum" element={
            <ActivePreventivasBMSSCACFTVRoute>
              <PreventivasAreaComum user={user} shoppingsMetadata={shoppingsMetadata} sistema="bms-sca-cftv" />
            </ActivePreventivasBMSSCACFTVRoute>
          } />
          <Route path="bms-sca-cftv/corretivas" element={
            <ActivePreventivasBMSSCACFTVRoute>
              <ActiveCorretivasRoute>
                <CorretivasOcorrencias user={user} shoppingsMetadata={shoppingsMetadata} />
              </ActiveCorretivasRoute>
            </ActivePreventivasBMSSCACFTVRoute>
          } />
          <Route path="bms-sca-cftv/relatorios" element={
            <ActivePreventivasBMSSCACFTVRoute>
              <ActiveReportsRoute>
                <Relatorios shoppingsMetadata={shoppingsMetadata} />
              </ActiveReportsRoute>
            </ActivePreventivasBMSSCACFTVRoute>
          } />
          <Route path="bms-sca-cftv/cadastros" element={
            <ActivePreventivasBMSSCACFTVRoute>
              <Cadastros shoppingsMetadata={shoppingsMetadata} />
            </ActivePreventivasBMSSCACFTVRoute>
          } />
        </Route>
      </Routes>
      <InstallPWA />
    </>
  );
}

export default App;
