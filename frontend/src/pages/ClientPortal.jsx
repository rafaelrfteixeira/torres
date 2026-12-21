import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  CalendarCheck,
  Cpu,
  KeyRound,
  Video,
  Store,
  Activity,
  PieChart,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import PreventivasPortalTab from '../components/portal/PreventivasPortalTab';
import LojasPortalTab from '../components/portal/LojasPortalTab';
import ExecutivoOSPortalTab from '../components/portal/ExecutivoOSPortalTab';

const NOMES_MESES = [
  { value: 1, label: 'Janeiro' },
  { value: 2, label: 'Fevereiro' },
  { value: 3, label: 'Março' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Maio' },
  { value: 6, label: 'Junho' },
  { value: 7, label: 'Julho' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Setembro' },
  { value: 10, label: 'Outubro' },
  { value: 11, label: 'Novembro' },
  { value: 12, label: 'Dezembro' },
];

const MODULE_ICONS = {
  'preventivas-sdai': CalendarCheck,
  'preventivas-bms': Cpu,
  'preventivas-sca': KeyRound,
  'preventivas-cftv': Video,
  'preventivas-bms-sca-cftv': Layers,
  'lojas-sdai': Store,
  'lojas-bms': Activity,
  'executivo-os': PieChart,
};

const MODULE_SUBTITLES = {
  'preventivas-sdai': 'Supervisão Técnica de Manutenções Preventivas e Rotinas SDAI',
  'preventivas-bms': 'Supervisão Técnica de Automação Predial (BMS)',
  'preventivas-sca': 'Supervisão Técnica de Sistema de Controle de Acesso (SCA)',
  'preventivas-cftv': 'Supervisão Técnica de Monitoramento e Câmeras (CFTV)',
  'preventivas-bms-sca-cftv': 'Supervisão Técnica Integrada de BMS, Controle de Acesso (SCA) e CFTV',
  'lojas-sdai': 'Acompanhamento de Vistorias SDAI em Lojas e Unidades',
  'lojas-bms': 'Acompanhamento de Vistorias BMS em Lojas e Unidades',
  'executivo-os': 'Relatório Executivo de Ordens de Serviço e Chamados',
};

export default function ClientPortal() {
  const { token } = useParams();

  const [client, setClient] = useState(null);
  const [clientLoading, setClientLoading] = useState(true);
  const [clientError, setClientError] = useState(null);

  const [activeTab, setActiveTab] = useState(null);
  const [moduleDataMap, setModuleDataMap] = useState({});
  const [loadingModule, setLoadingModule] = useState(false);
  const [moduleError, setModuleError] = useState(null);

  const hoje = new Date();
  const anoMax = Math.max(2027, hoje.getFullYear() + 1);
  const anosDisponiveis = Array.from({ length: anoMax - 2026 + 1 }, (_, i) => 2026 + i);
  const [mesSelecionado, setMesSelecionado] = useState(hoje.getMonth() + 1);
  const [anoSelecionado, setAnoSelecionado] = useState(
    hoje.getFullYear() > 2026 ? hoje.getFullYear() : 2026
  );

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

  // 1. Carregar metadados públicos do cliente a partir do token único
  useEffect(() => {
    let active = true;

    const loadClient = async () => {
      setClientLoading(true);
      setClientError(null);
      setModuleDataMap({});
      setActiveTab(null);

      try {
        const res = await fetch(`${API_URL}/public/portal/${encodeURIComponent(token)}`);
        const json = await res.json().catch(() => ({}));

        if (!res.ok || !json.success) {
          throw new Error(json.message || 'Link de acesso inválido ou indisponível.');
        }

        if (!active) return;
        setClient(json.data);
        if (json.data.modules?.length > 0) {
          setActiveTab(json.data.modules[0].id);
        }
      } catch (err) {
        if (!active) return;
        setClientError(err.message);
      } finally {
        if (active) setClientLoading(false);
      }
    };

    loadClient();
    return () => {
      active = false;
    };
  }, [token, API_URL]);

  const activeModuleObj = client?.modules?.find((m) => m.id === activeTab) || null;
  const isPreventivasTab = activeModuleObj?.category === 'preventivas';

  const getCacheKey = useCallback(
    (moduleId, category) => {
      if (category === 'preventivas') {
        const mesQuery = mesSelecionado === 'todos' ? new Date().getMonth() + 1 : mesSelecionado;
        return `${moduleId}:${mesQuery}:${anoSelecionado}`;
      }
      return moduleId;
    },
    [mesSelecionado, anoSelecionado]
  );

  // 2. Carregar dados diretamente do APP (SharePoint + Excel via backend)
  const fetchModuleData = useCallback(
    async (moduleObj, forceRefresh = false) => {
      if (!token || !moduleObj?.id) return;

      const moduleId = moduleObj.id;
      const cacheKey = getCacheKey(moduleId, moduleObj.category);

      setLoadingModule(true);
      setModuleError(null);

      try {
        const params = new URLSearchParams();
        if (moduleObj.category === 'preventivas') {
          const mesQuery = mesSelecionado === 'todos' ? new Date().getMonth() + 1 : mesSelecionado;
          params.set('mes', String(mesQuery));
          params.set('ano', String(anoSelecionado));
        }
        if (forceRefresh) {
          params.set('refresh', 'true');
        }
        const qs = params.toString() ? `?${params.toString()}` : '';

        const res = await fetch(
          `${API_URL}/public/portal/${encodeURIComponent(token)}/data/${encodeURIComponent(
            moduleId
          )}${qs}`
        );
        const json = await res.json().catch(() => ({}));

        if (!res.ok || !json.success) {
          throw new Error(json.message || 'Falha ao carregar os dados deste painel.');
        }

        setModuleDataMap((prev) => ({
          ...prev,
          [cacheKey]: {
            data: json.data,
            cachedAt: json.cachedAt,
          },
        }));
      } catch (err) {
        setModuleError(err.message);
      } finally {
        setLoadingModule(false);
      }
    },
    [token, API_URL, getCacheKey, mesSelecionado, anoSelecionado]
  );

  const currentCacheKey = activeModuleObj
    ? getCacheKey(activeModuleObj.id, activeModuleObj.category)
    : null;
  const currentModuleEntry = currentCacheKey ? moduleDataMap[currentCacheKey] : null;

  useEffect(() => {
    if (activeModuleObj && !currentModuleEntry) {
      fetchModuleData(activeModuleObj, false);
    }
  }, [activeModuleObj, currentModuleEntry, fetchModuleData]);

  useEffect(() => {
    if (client?.name) {
      document.title = `Portal do Cliente — ${client.name} | TorresCx`;
    }
  }, [client]);

  if (clientLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-8 text-center max-w-sm w-full space-y-4">
          <img src="/logo.png" alt="TorresCx" className="h-12 mx-auto object-contain" />
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-brand-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-600">Carregando Portal do Cliente...</p>
        </div>
      </div>
    );
  }

  if (clientError || !client) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-rose-200 shadow-lg p-8 text-center max-w-md w-full space-y-4">
          <img src="/logo.png" alt="TorresCx" className="h-12 mx-auto object-contain" />
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Acesso Indisponível</h1>
          <p className="text-sm text-slate-600">
            {clientError || 'Este link de dashboard não é válido ou foi revogado.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* TOPBAR PADRÃO TORRESCX */}
      <div className="bg-slate-900 border-b border-slate-700/50 px-4 sm:px-6 py-2.5 text-white">
        <div className="max-w-[1600px] mx-auto flex justify-between items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-brand-400" />
            <span className="font-semibold text-white">Portal Exclusivo do Cliente</span>
            <span className="hidden sm:inline text-slate-500">•</span>
            <span className="hidden sm:inline text-slate-400">Acesso Somente Leitura</span>
          </div>
          {currentModuleEntry?.cachedAt && (
            <span className="text-[11px] text-slate-400">
              Atualizado às{' '}
              {new Date(currentModuleEntry.cachedAt).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}
        </div>
      </div>

      {/* HEADER INSTITUCIONAL (PADRÃO DO APP: bg-brand-800 + LOGOS TORRESCX E CLIENTE) */}
      <header className="bg-brand-800 text-white shadow-md sticky top-0 z-40">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 sm:py-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="bg-white rounded-lg px-2.5 py-1.5 shadow-sm shrink-0">
                <img src="/logo.png" alt="TorresCx" className="h-8 sm:h-10 object-contain" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] sm:text-xs font-semibold tracking-wider text-blue-200 uppercase block">
                  TorresCx — Sistemas de Automação
                </span>
                <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white leading-tight mt-0.5 truncate">
                  Portal de Manutenção — {client.name}
                </h1>
                <p className="text-xs text-blue-100/80 mt-0.5 truncate">
                  {MODULE_SUBTITLES[activeTab] || 'Monitoramento de Ativos e Ocorrências'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isPreventivasTab && (
                <div className="flex items-center gap-2 bg-slate-900/60 p-1.5 rounded-lg border border-white/15">
                  <select
                    value={mesSelecionado}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMesSelecionado(val === 'todos' ? 'todos' : Number(val));
                    }}
                    className="bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5 rounded border border-slate-600 focus:outline-none cursor-pointer"
                  >
                    <option value="todos">Todos os meses</option>
                    {NOMES_MESES.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={anoSelecionado}
                    onChange={(e) => setAnoSelecionado(Number(e.target.value))}
                    className="bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5 rounded border border-slate-600 focus:outline-none cursor-pointer"
                  >
                    {anosDisponiveis.map((anoOpt) => (
                      <option key={anoOpt} value={anoOpt}>
                        {anoOpt}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={() => activeModuleObj && fetchModuleData(activeModuleObj, true)}
                disabled={loadingModule}
                className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                title="Atualizar dados agora"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingModule ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Atualizar</span>
              </button>

              {client.logo ? (
                <div className="bg-white rounded-lg px-3 py-1.5 shadow-sm">
                  <img
                    src={client.logo}
                    alt={client.name}
                    className="h-7 sm:h-9 object-contain"
                  />
                </div>
              ) : (
                <div className="bg-white text-slate-800 font-bold px-3 py-1.5 rounded-lg shadow-sm text-xs">
                  {client.name}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* BARRA DE NAVEGAÇÃO ENTRE DASHBOARDS DO CLIENTE */}
        {client.modules.length > 0 && (
          <div className="bg-brand-900/75 border-t border-white/10">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2">
              <nav className="flex items-center gap-1.5 overflow-x-auto">
                {client.modules.map((mod) => {
                  const Icon = MODULE_ICONS[mod.id] || Activity;
                  const isActive = activeTab === mod.id;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => setActiveTab(mod.id)}
                      className={`flex-none flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs transition-all cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-white text-brand-800 font-bold shadow-sm'
                          : 'text-blue-100 hover:text-white hover:bg-white/10 font-semibold'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{mod.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}
      </header>

      {/* CONTEÚDO DO MÓDULO ATIVO */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 sm:p-6">
        {client.modules.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
            Nenhum painel habilitado para este cliente no momento.
          </div>
        ) : loadingModule && !currentModuleEntry ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
            <div className="flex flex-col items-center gap-3">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600" />
              <p className="text-brand-700 text-sm font-semibold">
                Carregando dados de {activeModuleObj?.label}...
              </p>
            </div>
          </div>
        ) : moduleError && !currentModuleEntry ? (
          <div className="bg-white rounded-xl border border-rose-200 shadow-sm p-8 text-center max-w-xl mx-auto space-y-3">
            <p className="text-rose-600 text-sm font-semibold">{moduleError}</p>
            <button
              type="button"
              onClick={() => activeModuleObj && fetchModuleData(activeModuleObj, true)}
              className="px-4 py-2 bg-brand-700 hover:bg-brand-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              Tentar Novamente
            </button>
          </div>
        ) : currentModuleEntry ? (
          <>
            {activeModuleObj?.category === 'preventivas' && (
              <PreventivasPortalTab
                key={activeTab}
                rawData={currentModuleEntry.data}
                system={activeModuleObj.system}
                mesSelecionado={mesSelecionado}
                anoSelecionado={anoSelecionado}
              />
            )}
            {activeModuleObj?.category === 'lojas' && (
              <LojasPortalTab
                key={activeTab}
                rawData={currentModuleEntry.data}
                system={activeModuleObj.system}
              />
            )}
            {activeModuleObj?.category === 'executivo' && (
              <ExecutivoOSPortalTab key={activeTab} rawData={currentModuleEntry.data} />
            )}
          </>
        ) : null}
      </main>

      {/* RODAPÉ INSTITUCIONAL */}
      <footer className="bg-white border-t border-slate-200 text-center py-4 px-4 text-xs text-slate-500 mt-auto">
        &copy; {new Date().getFullYear()} TorresCx — Gestão Inteligente, Supervisão de Sistemas Prediais e Manutenção
        Especializada.
      </footer>
    </div>
  );
}
