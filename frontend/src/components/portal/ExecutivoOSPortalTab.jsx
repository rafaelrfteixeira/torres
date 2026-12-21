import { useState, useMemo } from 'react';
import {
  SlidersHorizontal,
  FileCheck2,
  Search,
  ListChecks,
  AlertTriangle,
  Clock,
  Package,
  CheckCircle2,
} from 'lucide-react';

const MESES_EXTENSO = [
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

const PIE_COLORS = ['#4f46e5', '#f59e0b', '#10b981', '#f43f5e', '#8b5cf6', '#06b6d4'];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildPieSlicePath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

function getNiceChartCeiling(total) {
  if (total <= 0) return 5;
  const rawStep = total / 5;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  let stepMag = 1;
  if (norm > 5) stepMag = 10;
  else if (norm > 2) stepMag = 5;
  else if (norm > 1) stepMag = 2;
  const step = Math.max(1, stepMag * mag);
  return Math.ceil(total / step) * step;
}

function parseDateInfo(c) {
  let raw = c?.dataRelatada || c?.dataAtendimento || '';
  if (typeof raw === 'object' && raw !== null) {
    raw = raw.dateTime || '';
  }

  const str = String(raw).trim();
  if (str) {
    const ddmmyyyy = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (ddmmyyyy) {
      const day = Number(ddmmyyyy[1]);
      const month = Number(ddmmyyyy[2]);
      const year = Number(ddmmyyyy[3]);
      return {
        dataBr: `${ddmmyyyy[1]}/${ddmmyyyy[2]}/${ddmmyyyy[3]}`,
        mesAno: `${MESES_EXTENSO[month - 1]}/${year}`,
        timestamp: new Date(year, month - 1, day).getTime(),
      };
    }

    const yyyymmdd = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (yyyymmdd && !str.includes('T')) {
      const year = Number(yyyymmdd[1]);
      const month = Number(yyyymmdd[2]);
      const day = Number(yyyymmdd[3]);
      return {
        dataBr: `${yyyymmdd[3]}/${yyyymmdd[2]}/${yyyymmdd[1]}`,
        mesAno: `${MESES_EXTENSO[month - 1]}/${year}`,
        timestamp: new Date(year, month - 1, day).getTime(),
      };
    }

    const dt = new Date(str);
    if (!isNaN(dt.getTime())) {
      const dia = String(dt.getUTCDate()).padStart(2, '0');
      const mes = String(dt.getUTCMonth() + 1).padStart(2, '0');
      const ano = dt.getUTCFullYear();
      return {
        dataBr: `${dia}/${mes}/${ano}`,
        mesAno: `${MESES_EXTENSO[dt.getUTCMonth()]}/${ano}`,
        timestamp: dt.getTime(),
      };
    }
  }

  // Fallback pelo padrão numérico da OS (ex: 20260825001)
  if (c?.osNumber) {
    const match = String(c.osNumber).trim().match(/^(\d{4})(\d{2})(\d{2})/);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      if (year >= 2020 && year <= 2035 && month >= 1 && month <= 12) {
        return {
          dataBr: `${match[3]}/${match[2]}/${match[1]}`,
          mesAno: `${MESES_EXTENSO[month - 1]}/${year}`,
          timestamp: new Date(year, month - 1, day).getTime(),
        };
      }
    }
  }

  return { dataBr: 'Não informada', mesAno: 'Todos', timestamp: 0 };
}

export default function ExecutivoOSPortalTab({ rawData }) {
  const [filterMesAno, setFilterMesAno] = useState('Todos');
  const [filterCategoria, setFilterCategoria] = useState('Todos');
  const [filterStatus, setFilterStatus] = useState('Todos');
  const [filterPrioridade, setFilterPrioridade] = useState('Todos');
  const [searchBar, setSearchBar] = useState('');
  const [hoveredCat, setHoveredCat] = useState(null);
  const [hoveredStatus, setHoveredStatus] = useState(null);

  // Consome diretamente o array retornado por corretivas.controller.js -> getCorretivas
  const items = useMemo(() => {
    const lista = Array.isArray(rawData) ? rawData : [];

    return lista
      .filter((item) => item && typeof item === 'object')
      .map((item, index) => {
        const { dataBr, mesAno, timestamp } = parseDateInfo(item);
        const categoriaBruta = item.categoria
          ? String(item.categoria).trim()
          : 'SDAI / Automação';
        const categoriaCurta = categoriaBruta.includes(' - ')
          ? categoriaBruta.split(' - ')[0]
          : categoriaBruta;

        let prioridadeTratada = item.prioridade ? String(item.prioridade).trim() : 'Normal';
        if (prioridadeTratada.toLowerCase() === 'critico') prioridadeTratada = 'Crítico';

        const osRaw = item.osNumber != null ? String(item.osNumber).trim() : String(item.id || index + 1);
        const osFormatted = osRaw.toUpperCase().startsWith('OS')
          ? osRaw
          : `OS-${osRaw.padStart(3, '0')}`;

        let statusTratado = item.status ? String(item.status).trim() : 'Pendente';
        if (statusTratado.toLowerCase() === 'pendente') statusTratado = 'Pendente';

        return {
          id: item.id || index + 1,
          os: osFormatted,
          dataRelatada: dataBr,
          mesAno,
          timestamp,
          titulo: item.titulo ? String(item.titulo).trim() : 'Atividade de Manutenção',
          solicitante: item.solicitante || 'Manutenção',
          categoria: categoriaBruta,
          categoriaCurta,
          descricao: item.descricaoDefeito || 'Sem detalhes adicionais',
          prioridade: prioridadeTratada,
          status: statusTratado,
          resolucao: item.resolucaoProblema || 'Sem informações registradas',
        };
      });
  }, [rawData]);

  const mesesDisponiveis = useMemo(() => {
    const set = new Set();
    items.forEach((i) => {
      if (i.mesAno !== 'Todos') set.add(i.mesAno);
    });
    return Array.from(set).sort();
  }, [items]);

  const categoriasDisponiveis = useMemo(() => {
    const set = new Set();
    items.forEach((i) => {
      if (i.categoria) set.add(i.categoria);
    });
    return Array.from(set).sort();
  }, [items]);

  const filteredData = useMemo(() => {
    const q = searchBar.toLowerCase();
    return items
      .filter((item) => {
        const matchMes = filterMesAno === 'Todos' || item.mesAno === filterMesAno;
        const matchCat = filterCategoria === 'Todos' || item.categoria === filterCategoria;
        const matchStat =
          filterStatus === 'Todos' || item.status.toLowerCase() === filterStatus.toLowerCase();
        const matchPri = filterPrioridade === 'Todos' || item.prioridade === filterPrioridade;
        const matchSearch =
          !q ||
          item.os.toLowerCase().includes(q) ||
          item.titulo.toLowerCase().includes(q) ||
          item.descricao.toLowerCase().includes(q) ||
          item.resolucao.toLowerCase().includes(q);
        return matchMes && matchCat && matchStat && matchPri && matchSearch;
      })
      .sort((a, b) => b.timestamp - a.timestamp || Number(b.id) - Number(a.id));
  }, [items, filterMesAno, filterCategoria, filterStatus, filterPrioridade, searchBar]);

  const stats = useMemo(() => {
    const total = filteredData.length;
    const concluidos = filteredData.filter((d) => {
      const s = d.status.toLowerCase();
      return s === 'concluído' || s === 'concluido' || s === 'concluída' || s === 'concluida';
    }).length;
    const andamento = filteredData.filter((d) => d.status.toLowerCase() === 'em andamento').length;
    const pendentes = filteredData.filter((d) => d.status.toLowerCase() === 'pendente').length;
    const aguardando = filteredData.filter((d) =>
      d.status.toLowerCase().includes('aguardando')
    ).length;

    const porCategoria = {};
    filteredData.forEach((d) => {
      const label = d.categoriaCurta || 'Outros';
      porCategoria[label] = (porCategoria[label] || 0) + 1;
    });

    return { total, concluidos, andamento, pendentes, aguardando, porCategoria };
  }, [filteredData]);

  const pieSlices = useMemo(() => {
    const entries = Object.entries(stats.porCategoria).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((acc, [, v]) => acc + v, 0);
    if (total === 0) return [];

    let currentAngle = 0;

    return entries.map(([label, value], i) => {
      const pctNum = (value / total) * 100;
      const sweep = (value / total) * 360;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sweep;
      currentAngle = endAngle;

      return {
        label,
        value,
        pct: pctNum.toFixed(1),
        color: PIE_COLORS[i % PIE_COLORS.length],
        isFullCircle: entries.length === 1 || sweep >= 359.99,
        path: sweep < 359.99 ? buildPieSlicePath(100, 100, 88, startAngle, endAngle) : '',
      };
    });
  }, [stats.porCategoria]);

  const statusColumns = useMemo(() => {
    const totalBase = Math.max(0, stats.total);
    const defs = [
      {
        key: 'concluido',
        label: 'Concluído',
        value: stats.concluidos,
        barColor: 'bg-emerald-500',
        hoverColor: 'hover:bg-emerald-600',
        dotColor: 'bg-emerald-500',
        textColor: 'text-emerald-700',
      },
      {
        key: 'andamento',
        label: 'Em andamento',
        value: stats.andamento,
        barColor: 'bg-amber-500',
        hoverColor: 'hover:bg-amber-600',
        dotColor: 'bg-amber-500',
        textColor: 'text-amber-700',
      },
      {
        key: 'pendente',
        label: 'Pendente',
        value: stats.pendentes,
        barColor: 'bg-rose-500',
        hoverColor: 'hover:bg-rose-600',
        dotColor: 'bg-rose-500',
        textColor: 'text-rose-700',
      },
      {
        key: 'aguardando',
        label: 'Aguardando peça',
        value: stats.aguardando,
        barColor: 'bg-purple-500',
        hoverColor: 'hover:bg-purple-600',
        dotColor: 'bg-purple-500',
        textColor: 'text-purple-700',
      },
    ];

    return defs.map((d) => ({
      ...d,
      pct: totalBase > 0 ? ((d.value / totalBase) * 100).toFixed(1) : '0.0',
      pctNum: totalBase > 0 ? (d.value / totalBase) * 100 : 0,
    }));
  }, [stats]);

  const chartCeiling = useMemo(() => getNiceChartCeiling(stats.total), [stats.total]);
  const yTicks = useMemo(() => {
    const ticks = [];
    for (let i = 5; i >= 0; i--) {
      ticks.push(Math.round((chartCeiling / 5) * i));
    }
    return ticks;
  }, [chartCeiling]);

  return (
    <div className="space-y-6">
      {/* FILTROS */}
      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <SlidersHorizontal className="w-4 h-4 text-brand-600" />
            <h2>Filtros Dinâmicos de Controle de OS</h2>
          </div>

          <div className="flex items-center gap-2 bg-brand-50 border border-brand-200 px-3.5 py-1.5 rounded-lg shrink-0">
            <FileCheck2 className="w-4 h-4 text-emerald-600" />
            <span className="text-[11px] font-bold text-slate-600 uppercase">
              Status do Contrato:
            </span>
            <span className="text-xs font-extrabold text-emerald-700">
              {items.length} Atividades Mapeadas
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
              Mês / Ano
            </label>
            <select
              value={filterMesAno}
              onChange={(e) => setFilterMesAno(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <option value="Todos">Todos os Períodos</option>
              {mesesDisponiveis.map((m) => (
                <option key={m} value={m}>
                  {m.replace('/', ' / ')}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
              Categoria de Sistema
            </label>
            <select
              value={filterCategoria}
              onChange={(e) => setFilterCategoria(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <option value="Todos">Todas as Categorias</option>
              {categoriasDisponiveis.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.includes(' - ') ? cat.split(' - ')[0] : cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
              Status Operacional
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <option value="Todos">Todos os Status</option>
              <option value="Concluído">Concluído</option>
              <option value="Em andamento">Em andamento</option>
              <option value="Pendente">Pendente</option>
              <option value="Aguardando peça">Aguardando peça</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
              Criticidade
            </label>
            <select
              value={filterPrioridade}
              onChange={(e) => setFilterPrioridade(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <option value="Todos">Todas as Prioridades</option>
              <option value="Crítico">Crítico</option>
              <option value="Alta">Alta</option>
              <option value="Normal">Normal</option>
              <option value="Baixa">Baixa</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
              Busca por Termo
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchBar}
                onChange={(e) => setSearchBar(e.target.value)}
                placeholder="Buscar OS, ativo..."
                className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-3 p-2 text-xs"
              />
            </div>
          </div>
        </div>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Total de Chamados
            </p>
            <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</h3>
          </div>
          <div className="p-3 bg-brand-50 text-brand-600 rounded-lg">
            <ListChecks className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-rose-200 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-rose-500 uppercase tracking-wider">
              Pendentes
            </p>
            <h3 className="text-2xl font-extrabold text-rose-600 mt-1">{stats.pendentes}</h3>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Em Andamento
            </p>
            <h3 className="text-2xl font-extrabold text-amber-500 mt-1">{stats.andamento}</h3>
          </div>
          <div className="p-3 bg-amber-50 text-amber-500 rounded-lg">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Aguardando Peças
            </p>
            <h3 className="text-2xl font-extrabold text-purple-600 mt-1">{stats.aguardando}</h3>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Concluídas
            </p>
            <h3 className="text-2xl font-extrabold text-emerald-600 mt-1">{stats.concluidos}</h3>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* GRÁFICOS */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. VOLUME POR CATEGORIA DE ATIVOS (PIZZA PADRÃO HTML + LEITURA DETALHADA) */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Volume por Categoria de Ativos
            </h3>
            <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
              Total: {stats.total} OS
            </span>
          </div>

          {pieSlices.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              Sem dados para o período selecionado.
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-5 py-1">
              <div className="relative flex items-center justify-center">
                <svg viewBox="0 0 200 200" className="w-52 h-52 overflow-visible drop-shadow-xs">
                  {pieSlices.map((s) => {
                    const isHovered = hoveredCat === s.label;
                    const isDimmed = hoveredCat !== null && !isHovered;
                    if (s.isFullCircle) {
                      return (
                        <circle
                          key={s.label}
                          cx="100"
                          cy="100"
                          r="88"
                          fill={s.color}
                          stroke="#ffffff"
                          strokeWidth="2"
                          className="transition-all duration-200 cursor-pointer"
                          style={{ opacity: isDimmed ? 0.55 : 1 }}
                          onMouseEnter={() => setHoveredCat(s.label)}
                          onMouseLeave={() => setHoveredCat(null)}
                        />
                      );
                    }
                    return (
                      <path
                        key={s.label}
                        d={s.path}
                        fill={s.color}
                        stroke="#ffffff"
                        strokeWidth="2"
                        className="transition-all duration-200 cursor-pointer origin-center"
                        style={{
                          opacity: isDimmed ? 0.55 : 1,
                          transform: isHovered ? 'scale(1.03)' : 'scale(1)',
                        }}
                        onMouseEnter={() => setHoveredCat(s.label)}
                        onMouseLeave={() => setHoveredCat(null)}
                      />
                    );
                  })}
                </svg>

                {hoveredCat && (() => {
                  const active = pieSlices.find((s) => s.label === hoveredCat);
                  if (!active) return null;
                  return (
                    <div className="pointer-events-none absolute -top-2 bg-slate-900 text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg shadow-lg whitespace-nowrap z-10">
                      <span className="font-bold">{active.label}:</span> {active.value} OS (
                      {active.pct}%)
                    </div>
                  );
                })()}
              </div>

              {/* Legenda centralizada abaixo (padrão HTML) com volume + percentual */}
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 w-full pt-1 border-t border-slate-100">
                {pieSlices.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onMouseEnter={() => setHoveredCat(s.label)}
                    onMouseLeave={() => setHoveredCat(null)}
                    className={`inline-flex items-center gap-2 text-xs px-2 py-1 rounded-md transition-colors cursor-default ${
                      hoveredCat === s.label ? 'bg-slate-100' : ''
                    }`}
                  >
                    <span
                      className="w-3.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="text-slate-700 font-semibold">{s.label}</span>
                    <span className="font-mono font-bold text-slate-900">
                      {s.value} ({s.pct}%)
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. DISTRIBUIÇÃO DE STATUS OPERACIONAL (COLUNAS VERTICAIS + ESCALA PELO TOTAL) */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Distribuição de Status Operacional
            </h3>
          </div>

          {/* Gráfico de Colunas Verticais com Eixo Y + Linha de Referência do Total */}
          <div className="flex-1 flex flex-col justify-end pt-12 pb-8">
            <div className="relative h-56 flex">
              {/* Eixo Y (ticks numéricos alinhados 1:1 com a grade) */}
              <div className="w-10 pr-2 relative h-full text-right text-[11px] font-mono text-slate-400 select-none">
                {yTicks.map((tick, idx) => {
                  const bottomPct = ((yTicks.length - 1 - idx) / (yTicks.length - 1)) * 100;
                  return (
                    <span
                      key={`${tick}-${idx}`}
                      className="absolute right-2 translate-y-1/2 leading-none"
                      style={{ bottom: `${bottomPct}%` }}
                    >
                      {tick}
                    </span>
                  );
                })}
              </div>

              {/* Área das colunas + gridlines */}
              <div className="relative flex-1 h-full border-l border-b border-slate-200">
                {/* Linhas horizontais de grade */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                  {yTicks.map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-full ${idx < yTicks.length - 1 ? 'border-t border-slate-100' : ''}`}
                    />
                  ))}
                </div>

                {/* Linha de referência do Total de Chamados Abertos */}
                {stats.total > 0 && (
                  <div
                    className="absolute left-0 right-0 border-t border-dashed border-slate-400/80 pointer-events-none z-10 flex justify-end"
                    style={{
                      bottom: `${Math.min(100, (stats.total / chartCeiling) * 100)}%`,
                    }}
                  >
                    <span className="-translate-y-full -mt-0.5 mr-1.5 text-[10px] font-bold text-slate-500 bg-white/95 px-1.5 rounded">
                      Total: {stats.total} OS (100%)
                    </span>
                  </div>
                )}

                {/* Colunas */}
                <div className="relative z-20 h-full grid grid-cols-4 gap-3 sm:gap-5 px-3 sm:px-6">
                  {statusColumns.map((col) => {
                    const heightPct =
                      chartCeiling > 0 ? Math.min(100, (col.value / chartCeiling) * 100) : 0;
                    const isHovered = hoveredStatus === col.key;

                    return (
                      <div
                        key={col.key}
                        className="relative h-full flex justify-center"
                        onMouseEnter={() => setHoveredStatus(col.key)}
                        onMouseLeave={() => setHoveredStatus(null)}
                      >
                        {/* Valor + % posicionados exatamente acima do topo da barra */}
                        <div
                          className="absolute text-center leading-tight select-none pointer-events-none transition-all duration-500 bg-white/90 px-1.5 py-0.5 rounded z-25"
                          style={{
                            bottom: `calc(${col.value > 0 ? heightPct : 0}% + 8px)`,
                          }}
                        >
                          <span
                            className={`block text-base sm:text-lg font-extrabold font-mono ${col.textColor}`}
                          >
                            {col.value}
                          </span>
                          <span className="block text-xs sm:text-sm font-bold text-slate-600">
                            ({col.pct}%)
                          </span>
                        </div>

                        {/* Barra vertical alinhada ao eixo Y */}
                        <div
                          className={`absolute bottom-0 w-full max-w-[68px] rounded-t-md transition-all duration-500 ${
                            col.value > 0
                              ? `${col.barColor} ${col.hoverColor} min-h-[5px] shadow-xs`
                              : 'bg-slate-200/70 h-[2px]'
                          } ${isHovered ? 'ring-2 ring-offset-1 ring-slate-300' : ''}`}
                          style={{
                            height: col.value > 0 ? `max(5px, ${heightPct}%)` : '2px',
                          }}
                        />

                        {/* Tooltip no hover */}
                        {isHovered && (
                          <div className="pointer-events-none absolute -top-8 bg-slate-900 text-white text-[11px] font-semibold px-2.5 py-1 rounded-md shadow-lg whitespace-nowrap z-30">
                            {col.label}: {col.value} de {stats.total} ({col.pct}%)
                          </div>
                        )}

                        {/* Rótulo no eixo X */}
                        <span className="absolute -bottom-6 text-[11px] font-semibold text-slate-600 text-center whitespace-nowrap">
                          {col.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TABELA DE OS */}
      <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <h3 className="font-bold text-slate-900 text-sm">
            Registros de Ordem de Serviço Encontrados
          </h3>
          <span className="text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200 px-3 py-1 rounded-full">
            {filteredData.length} OS listada(s)
          </span>
        </div>

        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-100 z-10 text-slate-600 uppercase text-[11px] font-bold tracking-wider">
              <tr>
                <th className="p-4 border-b border-slate-200 w-24">OS</th>
                <th className="p-4 border-b border-slate-200 w-32">Data Relatada</th>
                <th className="p-4 border-b border-slate-200 max-w-sm">Título / Ativo</th>
                <th className="p-4 border-b border-slate-200 w-40">Categoria</th>
                <th className="p-4 border-b border-slate-200 w-28">Prioridade</th>
                <th className="p-4 border-b border-slate-200 min-w-[140px] text-center">Status</th>
                <th className="p-4 border-b border-slate-200 max-w-md">Ação / Resolução</th>
              </tr>
            </thead>
            <tbody className="text-xs divide-y divide-slate-100">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    Nenhum registro localizado para os critérios informados.
                  </td>
                </tr>
              ) : (
                filteredData.map((item, idx) => {
                  const s = item.status.toLowerCase();
                  let badgeStatus = 'bg-slate-100 text-slate-800 border-slate-200';
                  if (s === 'concluído' || s === 'concluido' || s === 'concluída' || s === 'concluida') {
                    badgeStatus = 'bg-emerald-50 text-emerald-700 border-emerald-300 font-bold';
                  } else if (s === 'em andamento') {
                    badgeStatus = 'bg-amber-50 text-amber-700 border-amber-300 font-bold';
                  } else if (s === 'pendente') {
                    badgeStatus = 'bg-rose-50 text-rose-700 border-rose-300 font-bold';
                  } else if (s.includes('aguardando')) {
                    badgeStatus = 'bg-purple-50 text-purple-700 border-purple-300 font-bold';
                  }

                  let badgePri = 'text-slate-600 bg-slate-50 border-slate-200';
                  if (item.prioridade === 'Crítico') {
                    badgePri = 'text-rose-600 font-bold bg-rose-50 border-rose-200';
                  } else if (item.prioridade === 'Alta') {
                    badgePri = 'text-orange-600 font-semibold bg-orange-50 border-orange-200';
                  } else if (item.prioridade === 'Baixa') {
                    badgePri = 'text-brand-600 bg-brand-50 border-brand-200';
                  }

                  return (
                    <tr key={`${item.id}-${idx}`} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {item.os}
                      </td>
                      <td className="p-4 text-slate-500 whitespace-nowrap">{item.dataRelatada}</td>
                      <td className="p-4 text-slate-800 max-w-sm whitespace-normal break-words">
                        <div className="font-bold text-slate-900 leading-tight">{item.titulo}</div>
                        <div className="text-[11px] text-slate-500 mt-1.5 bg-slate-50 p-2 rounded border border-slate-100 leading-relaxed">
                          {item.descricao}
                        </div>
                      </td>
                      <td className="p-4 text-slate-600">{item.categoriaCurta}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded border text-[11px] ${badgePri}`}>
                          {item.prioridade}
                        </span>
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <span
                          className={`text-xs px-3 py-1 rounded-full border inline-block ${badgeStatus}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="p-4 text-slate-700 whitespace-normal break-words max-w-md">
                        {item.resolucao}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
