import { useParams, useLocation } from 'react-router-dom';

/**
 * Cadastros Page
 *
 * Página que exibe cards com links para planilhas Excel no SharePoint.
 * Cada card é um link externo para uma planilha específica do tenant/sistema.
 * A estrutura permite múltiplos links por disciplina.
 */
export default function Cadastros({ shoppingsMetadata = [] }) {
  const { tenant } = useParams();
  const location = useLocation();

  // Extrai o sistema da URL: /:tenant/:sistema/cadastros
  const pathParts = location.pathname.split('/');
  const tenantIndex = pathParts.indexOf(tenant);
  const sistema = tenantIndex >= 0 ? pathParts[tenantIndex + 1] : '';
  const isBMS = sistema === 'bms';
  const isSCA = sistema === 'sca';
  const isCFTV = sistema === 'cftv';
  const isHibrido = sistema === 'bms-sca-cftv';

  const currentShopping = shoppingsMetadata.find((s) => s.id === tenant) || {
    id: tenant,
    name: tenant,
    excelLojasUrl: '',
    excelPreventivasUrl: '',
    excelPreventivasBmsUrl: '',
    excelPreventivasScaUrl: '',
    excelPreventivasCftvUrl: '',
    excelPreventivasBmsScaCftvUrl: '',
    listaHistoricoPreventivas: null,
    listaHistoricoPreventivasBms: null,
    listaHistoricoPreventivasSca: null,
    listaHistoricoPreventivasCftv: null,
    listaHistoricoPreventivasBmsScaCftv: null,
    listaCorretivas: null,
    listaCorretivasBms: null,
    listaCorretivasSca: null,
    listaCorretivasCftv: null,
    listaCorretivasBmsScaCftv: null,
  };

  const sistemaLabel = isHibrido ? 'BMS / SCA / CFTV' : (sistema || '').toUpperCase();

  // Configuração dos links de planilhas por sistema
  // Estrutura extensível: cada sistema pode ter múltiplos links
  const getCadastroLinks = () => {
    const links = [];

    // Link principal de controle de lojas (SDAI e BMS)
    if ((sistema === 'sdai' || sistema === 'bms') && currentShopping.excelLojasUrl) {
      links.push({
        id: 'excel-lojas',
        title: 'Controle de Lojas',
        subtitle: 'Planilha de controle de lojas e códigos LUC',
        url: currentShopping.excelLojasUrl,
        icon: (
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125V5.625c0-.621.504-1.125 1.125-1.125h17.25c.621 0 1.125.504 1.125 1.125v12.75c0 .621-.504 1.125-1.125 1.125m-17.25 0V9m17.25 0V9m-18 4.5h18m-10.5-9V19.5m6-15V19.5" />
          </svg>
        ),
        color: 'emerald',
      });
    }

    // Link da Matriz Mestra de Preventivas (SDAI, BMS, SCA, CFTV e Híbrido)
    const matrizMestraUrl = isHibrido
      ? currentShopping.excelPreventivasBmsScaCftvUrl
      : (isCFTV
        ? currentShopping.excelPreventivasCftvUrl
        : (isSCA
          ? currentShopping.excelPreventivasScaUrl
          : (isBMS
            ? (currentShopping.excelPreventivasBmsUrl || currentShopping.excelPreventivasUrl)
            : currentShopping.excelPreventivasUrl)));

    if (matrizMestraUrl) {
      links.push({
        id: 'excel-preventivas',
        title: 'Matriz Mestra de Preventivas',
        subtitle: isHibrido
          ? 'Planilha de cronograma e matriz de preventiva BMS / SCA / CFTV'
          : (isCFTV
            ? 'Planilha de cronograma e matriz de preventiva CFTV'
            : (isSCA
              ? 'Planilha de cronograma e matriz de preventiva SCA'
              : (isBMS
                ? 'Planilha de cronograma e matriz de preventiva BMS'
                : 'Planilha de cronograma e matriz de manutenção preventiva'))),
        url: matrizMestraUrl,
        icon: (
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        ),
        color: 'blue',
      });
    }

    // Lista de Inspeção SDAI no SharePoint (Apenas SDAI)
    if (sistema === 'sdai' && currentShopping.listaSDAI) {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
      links.push({
        id: 'sharepoint-inspecao-sdai',
        title: 'Lista de Inspeção SDAI',
        subtitle: 'Base de checklists e inspeções de lojas no SharePoint',
        url: `${API_URL}/preventivas/go-to-list?list=listaSDAI&tenant=${tenant}`,
        icon: (
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
          </svg>
        ),
        color: 'rose',
      });
    }

    // Lista de Inspeção BMS no SharePoint (Apenas BMS)
    if (sistema === 'bms' && currentShopping.listaBMS) {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
      links.push({
        id: 'sharepoint-inspecao-bms',
        title: 'Lista de Inspeção BMS',
        subtitle: 'Base de checklists e inspeções de lojas no SharePoint',
        url: `${API_URL}/preventivas/go-to-list?list=listaBMS&tenant=${tenant}`,
        icon: (
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
          </svg>
        ),
        color: 'rose',
      });
    }

    // Lista de Corretivas no SharePoint
    const corretivasList = isHibrido
      ? (currentShopping.listaCorretivasBmsScaCftv || currentShopping.listaCorretivas)
      : (isCFTV
        ? (currentShopping.listaCorretivasCftv || currentShopping.listaCorretivas)
        : (isSCA
          ? (currentShopping.listaCorretivasSca || currentShopping.listaCorretivas)
          : (isBMS
            ? (currentShopping.listaCorretivasBms || currentShopping.listaCorretivas)
            : currentShopping.listaCorretivas)));

    if (corretivasList) {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
      const corretivasParam = isHibrido && currentShopping.listaCorretivasBmsScaCftv
        ? 'listaCorretivasBmsScaCftv'
        : (isCFTV && currentShopping.listaCorretivasCftv
          ? 'listaCorretivasCftv'
          : (isSCA && currentShopping.listaCorretivasSca
            ? 'listaCorretivasSca'
            : (isBMS && currentShopping.listaCorretivasBms ? 'listaCorretivasBms' : 'listaCorretivas')));
      const sistemaQueryCorr = isHibrido ? '&sistema=bms-sca-cftv' : (isCFTV ? '&sistema=cftv' : (isSCA ? '&sistema=sca' : (isBMS ? '&sistema=bms' : '')));
      links.push({
        id: 'sharepoint-corretivas',
        title: 'Lista de Corretivas / Ocorrências',
        subtitle: 'Base de chamados e ocorrências no SharePoint',
        url: `${API_URL}/preventivas/go-to-list?list=${corretivasParam}&tenant=${tenant}${sistemaQueryCorr}`,
        icon: (
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        ),
        color: 'purple',
      });
    }

    // Lista de Histórico de Preventivas no SharePoint
    const historicoList = isHibrido
      ? currentShopping.listaHistoricoPreventivasBmsScaCftv
      : (isCFTV
        ? currentShopping.listaHistoricoPreventivasCftv
        : (isSCA
          ? currentShopping.listaHistoricoPreventivasSca
          : (isBMS
            ? (currentShopping.listaHistoricoPreventivasBms || currentShopping.listaHistoricoPreventivas)
            : currentShopping.listaHistoricoPreventivas)));

    if (historicoList) {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
      const historicoParam = isHibrido && currentShopping.listaHistoricoPreventivasBmsScaCftv
        ? 'listaHistoricoPreventivasBmsScaCftv'
        : (isCFTV && currentShopping.listaHistoricoPreventivasCftv
          ? 'listaHistoricoPreventivasCftv'
          : (isSCA && currentShopping.listaHistoricoPreventivasSca
            ? 'listaHistoricoPreventivasSca'
            : (isBMS && currentShopping.listaHistoricoPreventivasBms
              ? 'listaHistoricoPreventivasBms'
              : 'listaHistoricoPreventivas')));
      const sistemaQuery = isHibrido ? '&sistema=bms-sca-cftv' : (isCFTV ? '&sistema=cftv' : (isSCA ? '&sistema=sca' : (isBMS ? '&sistema=bms' : '')));
      links.push({
        id: 'sharepoint-preventivas',
        title: 'Histórico de Preventivas Realizadas',
        subtitle: isHibrido
          ? 'Registro e banco de vistorias BMS / SCA / CFTV no SharePoint'
          : (isCFTV
            ? 'Registro e banco de vistorias CFTV no SharePoint'
            : (isSCA
              ? 'Registro e banco de vistorias SCA no SharePoint'
              : (isBMS
                ? 'Registro e banco de vistorias BMS no SharePoint'
                : 'Registro e banco de vistorias no SharePoint'))),
        url: `${API_URL}/preventivas/go-to-list?list=${historicoParam}&tenant=${tenant}${sistemaQuery}`,
        icon: (
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
        ),
        color: 'purple',
      });
    }

    return links;
  };

  const links = getCadastroLinks();

  const colorMap = {
    emerald: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-600',
      border: 'border-emerald-200',
      hoverBorder: 'hover:border-emerald-400',
      gradient: 'from-emerald-500 to-green-600',
    },
    blue: {
      bg: 'bg-blue-50',
      text: 'text-blue-600',
      border: 'border-blue-200',
      hoverBorder: 'hover:border-blue-400',
      gradient: 'from-blue-500 to-indigo-600',
    },
    purple: {
      bg: 'bg-purple-50',
      text: 'text-purple-600',
      border: 'border-purple-200',
      hoverBorder: 'hover:border-purple-400',
      gradient: 'from-purple-500 to-indigo-600',
    },
    rose: {
      bg: 'bg-rose-50',
      text: 'text-rose-600',
      border: 'border-rose-200',
      hoverBorder: 'hover:border-rose-400',
      gradient: 'from-rose-500 to-red-600',
    },
    amber: {
      bg: 'bg-amber-50',
      text: 'text-amber-600',
      border: 'border-amber-200',
      hoverBorder: 'hover:border-amber-400',
      gradient: 'from-amber-500 to-orange-600',
    },
  };

  return (
    <div className="min-h-full">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <span className="inline-block px-2.5 py-0.5 bg-brand-50 text-brand-700 rounded-md text-xs font-semibold tracking-wide uppercase">
            {sistemaLabel}
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
          Cadastros
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Planilhas e documentos de referência — {currentShopping.name}
        </p>
      </div>

      {/* Cards grid */}
      {links.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {links.map((link) => {
            const colors = colorMap[link.color] || colorMap.emerald;
            return (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`group relative bg-white rounded-2xl border ${colors.border} shadow-sm
                           hover:shadow-lg ${colors.hoverBorder} hover:-translate-y-0.5
                           transition-all duration-300 ease-out
                           p-6 flex items-center gap-4
                           focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2`}
              >
                {/* Ícone */}
                <div className={`shrink-0 w-14 h-14 rounded-xl ${colors.bg} flex items-center justify-center ${colors.text} transition-transform duration-300 group-hover:scale-110`}>
                  {link.icon}
                </div>

                {/* Texto */}
                <div className="flex-1 min-w-0">
                  <h2 className="text-base font-bold text-slate-800 group-hover:text-slate-900 transition-colors truncate">
                    {link.title}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">
                    {link.subtitle}
                  </p>
                </div>

                {/* Ícone de link externo */}
                <svg
                  className="w-4 h-4 text-slate-300 group-hover:text-slate-500 transition-all duration-300 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
              </a>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16">
          <div className="mx-auto w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m6 4.125l2.25 2.25m0 0l2.25-2.25M12 13.875V7.5m0 0l-2.25 2.25M12 7.5l2.25 2.25" />
            </svg>
          </div>
          <p className="text-slate-500 font-medium">Nenhum cadastro disponível</p>
          <p className="text-slate-400 text-sm mt-1">
            Não há planilhas configuradas para {sistemaLabel} neste cliente.
          </p>
        </div>
      )}
    </div>
  );
}
