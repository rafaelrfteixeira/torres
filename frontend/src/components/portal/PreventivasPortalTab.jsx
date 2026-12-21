import { useState, useMemo, useEffect } from 'react';
import {
  Layers,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Calendar,
  Zap,
  Info,
  SlidersHorizontal,
  Search,
  SearchX,
  ClipboardList,
  X,
  CheckCircle,
  XCircle,
} from 'lucide-react';

const MESES_NOMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const SYSTEM_META = {
  sdai: {
    label: 'SDAI',
    filterTitle: 'Filtros Avançados de Cronograma SDAI',
    emptyChecklistNote: [
      'Inspeção visual e integridade física de detectores, acionadores e módulos',
      'Verificação de comunicação de laço e resposta na central de alarme',
      'Validação de status operacional e ausência de falhas de supervisão',
      'Limpeza preventiva e testes funcionais em campo',
    ],
  },
  bms: {
    label: 'BMS',
    filterTitle: 'Filtros Avançados de Cronograma BMS',
    emptyChecklistNote: [
      'Inspeção visual e integridade física de controladores, painéis e periféricos',
      'Verificação de comunicação de rede e sinais no sistema supervisório',
      'Validação de status online, envio e coerência de telemetria',
      'Reaperto de bornes e testes de comandos locais e remotos',
    ],
  },
  sca: {
    label: 'SCA',
    filterTitle: 'Filtros Avançados de Cronograma SCA',
    emptyChecklistNote: [
      'Inspeção visual de controladoras, leitoras biométricas/proximidade e fechaduras',
      'Verificação de comunicação em rede e registros de eventos no supervisório',
      'Teste de abertura, intertravamento e botoeiras de emergência',
      'Verificação de fonte nobreak e integridade de cabeamento',
    ],
  },
  cftv: {
    label: 'CFTV',
    filterTitle: 'Filtros Avançados de Cronograma CFTV',
    emptyChecklistNote: [
      'Inspeção visual de câmeras, suportes, caixas de passagem e racks',
      'Verificação de foco, enquadramento, limpeza de cúpula/lente e infravermelho',
      'Validação de gravação contínua/detecção e status no servidor NVR/VMS',
      'Conferência de alimentação PoE e conectividade de rede',
    ],
  },
  'bms-sca-cftv': {
    label: 'BMS / SCA / CFTV',
    filterTitle: 'Filtros Avançados de Cronograma BMS / SCA / CFTV',
    emptyChecklistNote: [
      'Inspeção visual e integridade física de controladores, leitoras, fechaduras e câmeras',
      'Verificação de comunicação de rede, sinais no supervisório e gravação NVR/VMS',
      'Testes funcionais de comandos, liberação de acesso e captura de vídeo',
      'Reaperto de bornes, conferência de alimentação e etiquetas de identificação',
    ],
  },
};

function normalizarTexto(txt) {
  if (!txt) return '';
  return txt.toString().replace(/\s+/g, ' ').trim().toUpperCase();
}

function resolveVisualStatus(d) {
  const ponto = (d.statusPonto || '').toLowerCase();
  if (ponto.includes('defeito')) return 'COM DEFEITO';
  if (ponto.includes('sem acesso')) return 'SEM ACESSO';
  if (d.realizado || d.status === 'realizado') return 'REALIZADO';
  if (d.status === 'atrasado') return 'ATRASADO';
  return 'PENDENTE';
}

function renderStatusBadge(visualStatus) {
  const styles = {
    REALIZADO: 'bg-emerald-50 text-emerald-700 border-emerald-300/80',
    ATRASADO: 'bg-rose-50 text-rose-700 border-rose-300/80',
    'SEM ACESSO': 'bg-purple-50 text-purple-700 border-purple-300/80',
    'COM DEFEITO': 'bg-amber-50 text-amber-700 border-amber-300/80',
    PENDENTE: 'bg-slate-100 text-slate-600 border-slate-300',
  };
  const dots = {
    REALIZADO: 'bg-emerald-600',
    ATRASADO: 'bg-rose-600',
    'SEM ACESSO': 'bg-purple-600',
    'COM DEFEITO': 'bg-amber-600',
    PENDENTE: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${
        styles[visualStatus] || styles.PENDENTE
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dots[visualStatus] || dots.PENDENTE}`} />
      {visualStatus}
    </span>
  );
}

export default function PreventivasPortalTab({
  rawData,
  system = 'sdai',
  mesSelecionado,
  anoSelecionado,
}) {
  const meta = SYSTEM_META[system] || SYSTEM_META.sdai;

  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [busca, setBusca] = useState('');
  const [ativoModal, setAtivoModal] = useState(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setAtivoModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const dispositivos = useMemo(() => {
    const lista = Array.isArray(rawData?.dispositivos) ? rawData.dispositivos : [];
    return lista.map((d) => ({
      ...d,
      visualStatus: resolveVisualStatus(d),
    }));
  }, [rawData]);

  const tiposDisponiveis = useMemo(() => {
    if (Array.isArray(rawData?.tiposUnicos) && rawData.tiposUnicos.length > 0) {
      return rawData.tiposUnicos;
    }
    return [...new Set(dispositivos.map((d) => d.tipo).filter(Boolean))].sort();
  }, [rawData, dispositivos]);

  const kpis = useMemo(() => {
    const backendKpis = rawData?.kpis || {};
    const totalGeral = backendKpis.totalBaseGeral ?? dispositivos.length;
    const totalInspecionadosGlobal =
      backendKpis.totalInspecionadoGeral ??
      dispositivos.filter((d) => d.realizadoGeral || d.realizado).length;
    const pctProgressoGlobal =
      backendKpis.percentualInspecionadoGeral ??
      (totalGeral > 0 ? Number(((totalInspecionadosGlobal / totalGeral) * 100).toFixed(1)) : 0);
    const aderenciaGeralPct = backendKpis.aderenciaGeral ?? 100;
    const atrasadosForaPrazo = backendKpis.pendenciasForaPrazoGeral ?? 0;

    if (mesSelecionado === 'todos') {
      const pendenciasMes = Math.max(0, totalGeral - totalInspecionadosGlobal);
      return {
        totalGeral,
        totalInspecionadosGlobal,
        pctProgressoGlobal,
        aderenciaGeralPct,
        atrasadosForaPrazo,
        metaMes: totalGeral,
        inspecionadosMes: totalInspecionadosGlobal,
        aderenciaMesPct: pctProgressoGlobal,
        pendenciasMes,
      };
    }

    return {
      totalGeral,
      totalInspecionadosGlobal,
      pctProgressoGlobal,
      aderenciaGeralPct,
      atrasadosForaPrazo,
      metaMes: backendKpis.metaMes ?? 0,
      inspecionadosMes: backendKpis.totalInspecionadoMes ?? 0,
      aderenciaMesPct: backendKpis.aderenciaMes ?? 0,
      pendenciasMes: backendKpis.pendenciasMes ?? 0,
    };
  }, [rawData, dispositivos, mesSelecionado]);

  const dispositivosDaCompetencia = useMemo(() => {
    if (mesSelecionado === 'todos') return dispositivos;
    return dispositivos.filter((item) => Number(item.mesNumero) === Number(mesSelecionado));
  }, [dispositivos, mesSelecionado]);

  const dadosFiltrados = useMemo(() => {
    const buscaNorm = normalizarTexto(busca);
    return dispositivosDaCompetencia.filter((item) => {
      const bateStatus = filtroStatus === 'todos' || item.visualStatus === filtroStatus;
      const bateTipo = filtroTipo === 'todos' || item.tipo === filtroTipo;
      const texto = normalizarTexto(
        `${item.tag} ${item.descricao} ${item.tipo} ${item.pavimento} ${item.laco} ${item.ultimoTeste}`
      );
      const bateBusca = !buscaNorm || texto.includes(buscaNorm);
      return bateStatus && bateTipo && bateBusca;
    });
  }, [dispositivosDaCompetencia, filtroStatus, filtroTipo, busca]);

  const labelCompetencia =
    mesSelecionado === 'todos'
      ? `TODOS OS MESES / ${anoSelecionado}`
      : `${(MESES_NOMES[Number(mesSelecionado) - 1] || '').toUpperCase()} / ${anoSelecionado}`;

  const checklistModal = useMemo(() => {
    const raw = ativoModal?.logChecklist;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [ativoModal]);

  return (
    <div className="space-y-6">
      {/* PANORAMA GERAL */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-brand-600" />
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Panorama Geral de Preventivas {meta.label} — Base de Dados Completa {anoSelecionado}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Base Total de Ativos
              </p>
              <h3 className="text-3xl font-extrabold text-slate-900 mt-1">
                {kpis.totalGeral.toLocaleString('pt-BR')}
              </h3>
              <p className="text-xs text-slate-500 mt-1.5">Dispositivos mapeados no plano anual</p>
            </div>
            <div className="p-3 bg-brand-50 text-brand-700 rounded-lg border border-brand-100">
              <Layers className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Progresso Global de Inspeções
              </p>
              <h3 className="text-3xl font-extrabold mt-1">
                <span className="text-emerald-600">
                  {kpis.totalInspecionadosGlobal.toLocaleString('pt-BR')}
                </span>
                <span className="text-slate-400 text-xl font-semibold">
                  {' '}
                  / {kpis.totalGeral.toLocaleString('pt-BR')}
                </span>
              </h3>
              <p className="text-xs text-emerald-600 font-semibold mt-1.5">
                {kpis.pctProgressoGlobal}% concluído da base total
              </p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Aderência ao Cronograma Geral
              </p>
              <h3 className="text-3xl font-extrabold text-indigo-600 mt-1">
                {kpis.aderenciaGeralPct}%
              </h3>
              <p className="text-xs text-slate-500 mt-1.5">Conclusão no mês limite programado</p>
            </div>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg border border-indigo-100">
              <Clock className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Pendências Fora do Prazo
              </p>
              <h3 className="text-3xl font-extrabold text-rose-600 mt-1 flex items-center">
                <span>{kpis.atrasadosForaPrazo}</span>
                {kpis.atrasadosForaPrazo > 0 && (
                  <span className="bg-rose-100 text-rose-700 text-[10px] font-bold px-2 py-0.5 rounded ml-2 uppercase">
                    Crítico
                  </span>
                )}
              </h3>
              <p className="text-xs text-rose-500 font-semibold mt-1.5">
                Mês programado ultrapassado
              </p>
            </div>
            <div className="p-3 bg-rose-50 text-rose-600 rounded-lg border border-rose-100">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
        </div>
      </section>

      {/* DESEMPENHO DA COMPETÊNCIA */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Desempenho da Competência Selecionada —{' '}
            <span className="text-slate-900">{labelCompetencia}</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Meta do Mês Selecionado
              </p>
              <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{kpis.metaMes}</h3>
              <p className="text-xs text-slate-500 mt-1.5">Dispositivos previstos para este mês</p>
            </div>
            <div className="p-3 bg-slate-100 text-slate-600 rounded-lg border border-slate-200">
              <Calendar className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
            <div className="w-full mr-3">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Inspecionados no Mês
              </p>
              <h3 className="text-3xl font-extrabold mt-1">
                <span className="text-emerald-600">{kpis.inspecionadosMes}</span>
                <span className="text-slate-400 text-xl font-semibold"> / {kpis.metaMes}</span>
              </h3>
              <div className="flex items-center gap-2 mt-2">
                <div className="w-24 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Number(kpis.aderenciaMesPct))}%` }}
                  />
                </div>
                <span className="text-[11px] text-emerald-600 font-bold">
                  {kpis.aderenciaMesPct}% da meta
                </span>
              </div>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100 shrink-0">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Aderência do Mês
              </p>
              <h3 className="text-3xl font-extrabold text-amber-500 mt-1">
                {kpis.aderenciaMesPct}%
              </h3>
              <p className="text-xs text-slate-500 mt-1.5">Conclusão na janela do mês</p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-lg border border-amber-100">
              <Zap className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Pendências no Mês
              </p>
              <h3 className="text-3xl font-extrabold text-brand-600 mt-1">{kpis.pendenciasMes}</h3>
              <p className="text-xs text-slate-500 mt-1.5">Dispositivos a realizar no mês</p>
            </div>
            <div className="p-3 bg-brand-50 text-brand-600 rounded-lg border border-brand-100">
              <Info className="w-6 h-6" />
            </div>
          </div>
        </div>
      </section>

      {/* FILTROS AVANÇADOS */}
      <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 mb-3.5 text-xs font-extrabold text-slate-700 uppercase tracking-wider">
          <SlidersHorizontal className="w-4 h-4 text-brand-600" />
          {meta.filterTitle}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1.5 font-bold uppercase tracking-wider">
              Status da Preventiva
            </label>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-brand-600 focus:bg-white cursor-pointer"
            >
              <option value="todos">Todos os Status</option>
              <option value="REALIZADO">Realizado</option>
              <option value="PENDENTE">Pendente</option>
              <option value="ATRASADO">Atrasado</option>
              <option value="SEM ACESSO">Sem Acesso</option>
              <option value="COM DEFEITO">Com Defeito</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1.5 font-bold uppercase tracking-wider">
              Tipo de Periférico
            </label>
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-brand-600 focus:bg-white cursor-pointer"
            >
              <option value="todos">Todos os Dispositivos</option>
              {tiposDisponiveis.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1.5 font-bold uppercase tracking-wider">
              Buscar Ativo / Pavimento
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Ex: DF, L01, 9PAV, Chiller..."
                className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-600 focus:bg-white"
              />
            </div>
          </div>
        </div>
      </section>

      {/* TABELA */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              {mesSelecionado === 'todos'
                ? `Detalhamento Técnico das Rotinas — ${meta.label}`
                : `Detalhamento Técnico das Rotinas do Mês — ${meta.label}`}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Visão consolidada a partir da base do SharePoint e logs operacionais
            </p>
          </div>
          <span className="text-xs font-bold bg-blue-50 text-blue-700 px-3 py-1 rounded-full border border-blue-200">
            Total Exibido: {dadosFiltrados.length} / {dispositivosDaCompetencia.length} Ativos
          </span>
        </div>

        <div className="overflow-x-auto max-h-[650px] overflow-y-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500 tracking-wider sticky top-0 z-10">
                <th className="p-4 w-16 text-center">Ações</th>
                <th className="p-4">Descrição / Localização</th>
                <th className="p-4">{system === 'sdai' ? 'Laço / Painel' : 'Tipo'}</th>
                <th className="p-4 text-center">Mês Limite</th>
                <th className="p-4">Último Teste</th>
                <th className="p-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {dadosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    <SearchX className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    {dispositivosDaCompetencia.length === 0
                      ? `Nenhuma preventiva ${meta.label} programada para esta competência.`
                      : 'Nenhum ativo correspondente aos filtros selecionados.'}
                  </td>
                </tr>
              ) : (
                dadosFiltrados.map((ativo) => {
                  const isAtrasado = ativo.visualStatus === 'ATRASADO';
                  const hasValidTag =
                    system !== 'sdai' &&
                    ativo.tag &&
                    ativo.tag !== ativo.descricao &&
                    !ativo.tag.startsWith('TAG-N/A') &&
                    !ativo.tag.startsWith('TAG-');
                  let titleText = hasValidTag
                    ? `${ativo.tag} - ${ativo.descricao}`
                    : ativo.descricao || ativo.tag;
                  if (system === 'bms-sca-cftv') {
                    const parts = [];
                    const pushUnique = (val) => {
                      const v = String(val || '').trim();
                      if (!v) return;
                      if (!parts.some((p) => p.toLowerCase() === v.toLowerCase())) parts.push(v);
                    };
                    const baseTag = (ativo.rawTag || ativo.tag || '').trim();
                    if (baseTag && baseTag !== 'TAG-N/A' && !baseTag.startsWith('TAG-')) pushUnique(baseTag);
                    pushUnique(ativo.descricao);
                    if (ativo.pavimento && ativo.pavimento !== 'Área Comum') pushUnique(ativo.pavimento);
                    if (parts.length > 0) titleText = parts.join(' - ');
                  }

                  return (
                    <tr
                      key={ativo.id}
                      onClick={() => setAtivoModal(ativo)}
                      className={`hover:bg-slate-50/80 transition-colors cursor-pointer ${
                        isAtrasado ? 'bg-rose-50/20' : ''
                      }`}
                    >
                      <td className="p-4 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAtivoModal(ativo);
                          }}
                          className="text-blue-600 hover:text-blue-800 font-bold text-xs cursor-pointer hover:underline"
                        >
                          Ver
                        </button>
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-slate-900 text-sm">{titleText}</div>
                        <div className="text-xs text-slate-400 font-medium mt-0.5">
                          {system === 'sdai' ? ativo.tipo : ativo.pavimento}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="text-xs bg-slate-100 px-2.5 py-1 rounded border border-slate-200 font-bold text-slate-700 inline-block">
                          {system === 'sdai' ? ativo.laco || '-' : ativo.tipo || 'Geral'}
                        </span>
                      </td>
                      <td className="p-4 text-center font-medium text-slate-600">
                        <span
                          className={`text-xs px-2.5 py-1 rounded border capitalize ${
                            isAtrasado
                              ? 'bg-rose-100 text-rose-700 font-bold border-rose-200'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          {ativo.mesMantencao}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-slate-500">{ativo.ultimoTeste}</td>
                      <td className="p-4 text-center">{renderStatusBadge(ativo.visualStatus)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* MODAL FICHA DE INSPEÇÃO TÉCNICA */}
      {ativoModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAtivoModal(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-brand-800 text-white px-6 py-4 flex items-center justify-between border-b border-brand-900">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 rounded-lg border border-white/15">
                  <ClipboardList className="w-5 h-5 text-blue-200" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white tracking-wide">
                    Ficha de Inspeção Técnica — {meta.label}
                  </h4>
                  <p className="text-xs text-blue-200">Registro direto do SharePoint / Matriz Mestra</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAtivoModal(null)}
                className="p-1.5 rounded-lg text-blue-100 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                aria-label="Fechar ficha"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Ativo / Localização
                  </span>
                  <h5 className="text-base font-extrabold text-slate-900 mt-0.5">
                    {ativoModal.descricao || ativoModal.tag}
                  </h5>
                  <p className="text-slate-500 mt-1">
                    <span className="font-semibold text-slate-700">{ativoModal.tipo}</span> ·{' '}
                    {ativoModal.tag
                      ? `${ativoModal.pavimento} · TAG: ${ativoModal.tag}`
                      : ativoModal.pavimento}{' '}
                    · Planejado: <strong>{ativoModal.mesMantencao}</strong>
                  </p>
                </div>
                {renderStatusBadge(ativoModal.visualStatus)}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase">
                    Responsável Técnico
                  </span>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {ativoModal.executor && ativoModal.executor !== '-'
                      ? ativoModal.executor
                      : 'TorresCx — Engenharia & Manutenção'}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase">
                    Data / Status de Execução
                  </span>
                  <p className="font-semibold text-slate-800 mt-0.5">{ativoModal.ultimoTeste}</p>
                </div>
              </div>

              {(ativoModal.visualStatus === 'COM DEFEITO' || ativoModal.osVinculadaId) && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-rose-800 uppercase flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" /> Ocorrência / Avaria Registrada
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white text-slate-700 border border-rose-200 font-bold text-[11px]">
                      OS Vinculada: {ativoModal.osVinculadaId || 'Pendente de abertura'}
                    </span>
                  </div>
                  {ativoModal.observacoes && (
                    <p className="text-rose-900 font-medium">{ativoModal.observacoes}</p>
                  )}
                </div>
              )}

              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Observações Técnicas
                </span>
                <p className="mt-1 p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-700">
                  {ativoModal.observacoes ||
                    (ativoModal.visualStatus === 'REALIZADO'
                      ? 'Preventiva marcada como realizada no cronograma anual.'
                      : 'Ativo cadastrado no plano de manutenções preventivas.')}
                </p>
              </div>

              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Checklist de Atividades
                </span>
                <div className="mt-1.5 border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                  {checklistModal.length > 0 ? (
                    checklistModal.map((item, idx) => {
                      const label = item.atividade || item.item || item.nome || `Item #${idx + 1}`;
                      const rawStatus = String(item.status ?? item.resposta ?? item.conforme ?? '')
                        .toLowerCase()
                        .trim();
                      const isOk = ['sim', 'ok', 'true', 'conforme'].includes(rawStatus);
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between px-4 py-2.5 bg-white hover:bg-slate-50"
                        >
                          <span className="font-medium text-slate-800">{label}</span>
                          <span
                            className={`inline-flex items-center gap-1 font-bold ${
                              isOk ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {isOk ? (
                              <CheckCircle className="w-4 h-4" />
                            ) : (
                              <XCircle className="w-4 h-4" />
                            )}
                            {isOk ? 'Concluído' : 'Pendente'}
                          </span>
                        </div>
                      );
                    })
                  ) : ativoModal.visualStatus === 'REALIZADO' ? (
                    <div className="p-3 text-slate-400 text-center italic">
                      Sem checklist detalhado registrado para esta execução.
                    </div>
                  ) : (
                    <div className="p-4 text-slate-600 bg-slate-50">
                      <p className="font-bold text-slate-800 mb-1.5">
                        Rotina Padrão de Inspeção Preventiva:
                      </p>
                      <ul className="list-disc list-inside space-y-1">
                        {meta.emptyChecklistNote.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
