import { useState, useMemo, Fragment } from 'react';
import {
  Store,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  PieChart,
  SlidersHorizontal,
  Search,
  ChevronRight,
  ChevronDown,
  History,
} from 'lucide-react';

function converterStringParaData(stringData) {
  if (!stringData || stringData === '-') return new Date(0);
  const partes = stringData.split('/');
  if (partes.length !== 3) return new Date(0);
  return new Date(partes[2], partes[1] - 1, partes[0]);
}

function calcularDiasEmPendencia(loja) {
  if (!loja || (loja.statusAtual !== 'Parcial' && loja.statusAtual !== 'Com Defeito')) {
    return null;
  }

  const datasPendencia = (loja.inspecoes || [])
    .filter((v) => v.status === 'Parcial' || v.status === 'Com Defeito')
    .map((v) => converterStringParaData(v.data))
    .filter((d) => d.getTime() > 0);

  if (datasPendencia.length === 0) return null;

  const maisAntiga = new Date(Math.min(...datasPendencia.map((d) => d.getTime())));
  const hoje = new Date();
  const hojeZero = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const antigaZero = new Date(
    maisAntiga.getFullYear(),
    maisAntiga.getMonth(),
    maisAntiga.getDate()
  );

  return Math.max(0, Math.floor((hojeZero - antigaZero) / (1000 * 60 * 60 * 24)));
}

function getStatusBadge(status, isBMS) {
  const map = {
    Normal: {
      label: 'Funcionando',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-300',
      dot: 'bg-emerald-600',
    },
    'Com Defeito': {
      label: 'Com Defeito',
      classes: 'bg-rose-50 text-rose-700 border-rose-300',
      dot: 'bg-rose-600',
    },
    Parcial: {
      label: 'Parcial',
      classes: 'bg-amber-50 text-amber-700 border-amber-300',
      dot: 'bg-amber-600',
    },
    'Sem Detecção': {
      label: isBMS ? 'Sem BMS' : 'Sem Detecção',
      classes: 'bg-slate-100 text-slate-600 border-slate-300',
      dot: 'bg-slate-400',
    },
  };
  const cfg = map[status] || map['Sem Detecção'];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${cfg.classes}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export default function LojasPortalTab({ rawData, system = 'sdai' }) {
  const isBMS = system === 'bms';

  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [filtroSegmento, setFiltroSegmento] = useState('todos');
  const [busca, setBusca] = useState('');
  const [expandedKeys, setExpandedKeys] = useState(new Set());

  // Consome diretamente { inspecoes, totalLojasPredio } de checklists.controller.js -> listReport
  const { lojasAgrupadas, totalLojasPredio } = useMemo(() => {
    const registrosBrutos = Array.isArray(rawData?.inspecoes) ? rawData.inspecoes : [];
    const totalPredio = Number(rawData?.totalLojasPredio) || 0;

    const mapaAgrupado = {};

    registrosBrutos.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const nomeLoja = item.Loja || 'N/A';
      const numeroLoja = item.Codigo_loja || 'N/A';
      const chaveUnica = `${nomeLoja}#${numeroLoja}`.toUpperCase();

      let statusItem = 'Normal';
      if (item.status_com_defeito === 'Sim') statusItem = 'Com Defeito';
      else if (item.status_funcionando_parcialmente === 'Sim') statusItem = 'Parcial';
      else if (
        item.status_nao_possui_deteccao === 'Sim' ||
        item.status_nao_possui_bms === 'Sim'
      ) {
        statusItem = 'Sem Detecção';
      } else if (item.status_funcionando_normalmente === 'Sim') {
        statusItem = 'Normal';
      }

      const disps = [];
      if (isBMS) {
        if (item.temp_amb_exist === 'Sim') disps.push('Temp. Amb.');
        if (item.temp_duto_exist === 'Sim') disps.push('Temp. Duto');
        if (item.panico_exist === 'Sim') disps.push('Pânico');
        if (item.movimento_exist === 'Sim') disps.push('Movimento');
        if (item.porta_exist === 'Sim') disps.push('Porta');
        if (item.barreira_exist === 'Sim') disps.push('Barreira');
        if (item.falta_fase_exist === 'Sim') disps.push('Falta Fase');
        if (item.fancoil_cmd_exist === 'Sim') disps.push('Fancoil Cmd');
        if (item.fancoil_status_exist === 'Sim') disps.push('Fancoil Status');
        if (item.vitrine_cmd_exist === 'Sim') disps.push('Vitrine Cmd');
        if (item.vitrine_status_exist === 'Sim') disps.push('Vitrine Status');
        if (item.medicao_exist === 'Sim') disps.push('Medição');
        if (item.hidrometro_exist === 'Sim') disps.push('Hidrômetro');
      } else {
        if (item.numero_DF > 0) disps.push(`${item.numero_DF} DF`);
        if (item.numero_DT > 0) disps.push(`${item.numero_DT} DT`);
        if (item.numero_AM > 0) disps.push(`${item.numero_AM} AM`);
        if (item.numero_DG > 0) disps.push(`${item.numero_DG} DG`);
        if (item.numero_modulos > 0) disps.push(`${item.numero_modulos} Mod`);
        if (item.numero_sirenes > 0) disps.push(`${item.numero_sirenes} Sir`);
      }

      const objetoInspecao = {
        data: item.Data || '-',
        inventario: disps.length > 0 ? disps.join(' | ') : 'Sem disp. alocados',
        status: statusItem,
        tecnico: item.engenheiro_tecnico || 'Não Informado',
        responsavelShopping: item.responsavel_shopping || '-',
        preventiva: item.manutencao_preventiva || 'Não',
        corretiva: item.manutencao_corretiva || 'Não',
        observacoes: item.observacoes || 'Nenhuma',
      };

      if (!mapaAgrupado[chaveUnica]) {
        mapaAgrupado[chaveUnica] = {
          key: chaveUnica,
          nomeLoja,
          numeroLoja,
          segmento: item.tipo_loja || 'Não Definido',
          inspecoes: [],
        };
      }
      mapaAgrupado[chaveUnica].inspecoes.push(objetoInspecao);
    });

    const agrupadas = Object.values(mapaAgrupado).map((loja) => {
      loja.inspecoes.sort(
        (a, b) => converterStringParaData(b.data) - converterStringParaData(a.data)
      );
      const ultima = loja.inspecoes[0];
      return {
        ...loja,
        statusAtual: ultima.status,
        inventarioAtual: ultima.inventario,
        ultimaData: ultima.data,
        diasPendencia: null,
      };
    });

    agrupadas.forEach((loja) => {
      loja.diasPendencia = calcularDiasEmPendencia(loja);
    });

    agrupadas.sort(
      (a, b) => converterStringParaData(b.ultimaData) - converterStringParaData(a.ultimaData)
    );

    return { lojasAgrupadas: agrupadas, totalLojasPredio: totalPredio };
  }, [rawData, isBMS]);

  const segmentosUnicos = useMemo(() => {
    return [...new Set(lojasAgrupadas.map((l) => l.segmento).filter(Boolean))].sort();
  }, [lojasAgrupadas]);

  const kpis = useMemo(() => {
    const inspecionadas = lojasAgrupadas.length;
    const defeitos = lojasAgrupadas.filter((d) => d.statusAtual === 'Com Defeito').length;
    const parciais = lojasAgrupadas.filter((d) => d.statusAtual === 'Parcial').length;
    const cobertura =
      totalLojasPredio > 0 ? ((inspecionadas / totalLojasPredio) * 100).toFixed(1) : '0.0';

    return { totalLojasPredio, inspecionadas, defeitos, parciais, cobertura };
  }, [lojasAgrupadas, totalLojasPredio]);

  const dadosFiltrados = useMemo(() => {
    const q = busca.toLowerCase();
    return lojasAgrupadas.filter((item) => {
      const bateStatus = filtroStatus === 'todos' || item.statusAtual === filtroStatus;
      const bateSeg = filtroSegmento === 'todos' || item.segmento === filtroSegmento;
      const bateBusca =
        !q ||
        item.nomeLoja.toLowerCase().includes(q) ||
        item.numeroLoja.toLowerCase().includes(q);
      return bateStatus && bateSeg && bateBusca;
    });
  }, [lojasAgrupadas, filtroStatus, filtroSegmento, busca]);

  const toggleHistorico = (key) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total de Lojas
            </p>
            <h3 className="text-3xl font-extrabold text-slate-900 mt-1">
              {kpis.totalLojasPredio > 0 ? kpis.totalLojasPredio : kpis.inspecionadas}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1">
              {kpis.totalLojasPredio > 0 ? 'Base cadastrada' : 'Lojas inspecionadas'}
            </p>
          </div>
          <div className="p-3 bg-slate-100 text-slate-600 rounded-lg">
            <Store className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Inspecionadas
            </p>
            <h3 className="text-3xl font-extrabold text-emerald-600 mt-1">
              {kpis.inspecionadas}
            </h3>
            <p className="text-[11px] text-slate-500 mt-1">Unidades vistoriadas</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Parcialmente Ok
            </p>
            <h3 className="text-3xl font-extrabold text-amber-600 mt-1">{kpis.parciais}</h3>
            <p className="text-[11px] text-slate-500 mt-1">Operação parcial</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-rose-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-rose-500 uppercase tracking-wider">Com Defeito</p>
            <h3 className="text-3xl font-extrabold text-rose-600 mt-1">{kpis.defeitos}</h3>
            <p className="text-[11px] text-rose-500 mt-1">Requer atenção</p>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cobertura</p>
            <h3 className="text-3xl font-extrabold text-brand-600 mt-1">{kpis.cobertura}%</h3>
            <p className="text-[11px] text-slate-500 mt-1">Do total de lojas</p>
          </div>
          <div className="p-3 bg-brand-50 text-brand-600 rounded-lg">
            <PieChart className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* FILTROS */}
      <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 mb-3.5 text-xs font-extrabold text-slate-700 uppercase tracking-wider">
          <SlidersHorizontal className="w-4 h-4 text-brand-600" />
          Filtros — Vistoria de Lojas ({isBMS ? 'BMS' : 'SDAI'})
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1.5 font-bold uppercase tracking-wider">
              Status Atual
            </label>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-brand-600 focus:bg-white cursor-pointer"
            >
              <option value="todos">Todos os Status</option>
              <option value="Normal">Funcionando Normalmente</option>
              <option value="Parcial">Funcionando Parcialmente</option>
              <option value="Com Defeito">Com Defeito</option>
              <option value="Sem Detecção">{isBMS ? 'Sem BMS' : 'Sem Detecção'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1.5 font-bold uppercase tracking-wider">
              Segmento
            </label>
            <select
              value={filtroSegmento}
              onChange={(e) => setFiltroSegmento(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-brand-600 focus:bg-white cursor-pointer"
            >
              <option value="todos">Todos os Segmentos</option>
              {segmentosUnicos.map((seg) => (
                <option key={seg} value={seg}>
                  {seg}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1.5 font-bold uppercase tracking-wider">
              Buscar Loja / LUC
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Nome ou número da loja..."
                className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-brand-600 focus:bg-white"
              />
            </div>
          </div>
        </div>
      </section>

      {/* TABELA AGRUPADA */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-white flex flex-wrap justify-between items-center gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm uppercase tracking-wider">
              PORTFÓLIO DE LOJAS E HISTÓRICO DE VISITAS
            </h3>
            <span className="text-xs text-slate-500 font-normal">
              (Clique na linha para expandir o histórico)
            </span>
          </div>
          <span className="text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200 px-3 py-1 rounded-full shadow-2xs">
            Lojas: {dadosFiltrados.length}
          </span>
        </div>

        <div className="overflow-x-auto max-h-[640px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 z-10 text-slate-500 uppercase text-[11px] font-bold tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-3.5 w-10" />
                <th className="px-5 py-3.5">NOME DA LOJA</th>
                <th className="px-5 py-3.5">
                  Nº /
                  <br />
                  CÓDIGO
                </th>
                <th className="px-5 py-3.5">SEGMENTO</th>
                <th className="px-5 py-3.5">
                  ÚLTIMO INVENTÁRIO
                  <br />
                  COLETADO
                </th>
                <th className="px-5 py-3.5 text-center">STATUS ATUAL</th>
                <th className="px-5 py-3.5 text-center">
                  TEMPO EM
                  <br />
                  PENDÊNCIA
                </th>
                <th className="px-5 py-3.5">
                  ÚLTIMA
                  <br />
                  INSPEÇÃO
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {dadosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-slate-400">
                    Nenhuma loja correspondente encontrada.
                  </td>
                </tr>
              ) : (
                dadosFiltrados.map((loja) => {
                  const isExpanded = expandedKeys.has(loja.key);
                  const pendenciaCor =
                    loja.statusAtual === 'Com Defeito'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200';

                  return (
                    <Fragment key={loja.key}>
                      <tr
                        onClick={() => toggleHistorico(loja.key)}
                        className="hover:bg-brand-50/40 transition-colors cursor-pointer select-none"
                      >
                        <td className="px-4 py-3.5 text-center text-brand-600">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 mx-auto" />
                          ) : (
                            <ChevronRight className="w-4 h-4 mx-auto" />
                          )}
                        </td>
                        <td className="px-5 py-3.5 font-extrabold text-slate-900 tracking-wide">
                          {loja.nomeLoja}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-slate-500">{loja.numeroLoja}</td>
                        <td className="px-5 py-3.5">
                          <span className="bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 font-semibold whitespace-nowrap">
                            {loja.segmento}
                          </span>
                        </td>
                        <td
                          className="px-5 py-3.5 font-bold text-brand-700 max-w-xs truncate"
                          title={loja.inventarioAtual}
                        >
                          {loja.inventarioAtual}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          {getStatusBadge(loja.statusAtual, isBMS)}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          {loja.diasPendencia !== null ? (
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold font-mono border whitespace-nowrap ${pendenciaCor}`}
                            >
                              {loja.diasPendencia} {loja.diasPendencia === 1 ? 'dia' : 'dias'}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono">-</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-slate-500 font-mono whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span>{loja.ultimaData}</span>
                            <span className="text-[10px] bg-brand-50 border border-brand-200 text-brand-700 px-1.5 py-0.5 rounded-full font-bold">
                              {loja.inspecoes.length}x
                            </span>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-100/50 border-b border-slate-200">
                          <td colSpan={8} className="p-4">
                            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
                              <div className="text-xs font-extrabold text-brand-700 bg-slate-100/90 px-4 py-2.5 border-b border-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
                                <History className="w-4 h-4 text-brand-700" />
                                HISTÓRICO DE INSPEÇÕES DESTA LOJA
                              </div>
                              <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                  <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 uppercase tracking-wider font-bold">
                                      <th className="py-2.5 px-4 border-r border-slate-200 whitespace-nowrap">
                                        DATA
                                      </th>
                                      <th className="py-2.5 px-4 border-r border-slate-200 whitespace-nowrap">
                                        DISPOSITIVOS ENCONTRADOS
                                      </th>
                                      <th className="py-2.5 px-4 border-r border-slate-200 whitespace-nowrap">
                                        DIAGNÓSTICO
                                      </th>
                                      <th className="py-2.5 px-4 border-r border-slate-200 whitespace-nowrap">
                                        TÉCNICO RESP.
                                      </th>
                                      <th className="py-2.5 px-4">OBSERVAÇÕES DE CAMPO</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {loja.inspecoes.map((ins, i) => (
                                      <tr
                                        key={i}
                                        className="border-b border-slate-200 last:border-b-0 text-xs text-slate-800 hover:bg-slate-50 transition-colors odd:bg-white even:bg-slate-50/70"
                                      >
                                        <td className="py-3 px-4 font-mono text-slate-900 font-bold border-r border-slate-200 whitespace-nowrap">
                                          {ins.data}
                                        </td>
                                        <td className="py-3 px-4 text-brand-700 font-bold border-r border-slate-200 whitespace-nowrap">
                                          {ins.inventario}
                                        </td>
                                        <td className="py-3 px-4 border-r border-slate-200 whitespace-nowrap">
                                          {getStatusBadge(ins.status, isBMS)}
                                        </td>
                                        <td className="py-3 px-4 text-slate-900 font-semibold border-r border-slate-200 whitespace-nowrap">
                                          {ins.tecnico}
                                        </td>
                                        <td className="py-3 px-4 text-slate-700 max-w-md break-words leading-relaxed">
                                          {ins.observacoes}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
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
