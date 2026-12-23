/**
 * clientMenuConfig.js — Configuração dos Menus por Cliente
 *
 * Define a estrutura hierárquica de menus/submenus para cada tenant.
 * Cada sistema (SDAI, BMS, SCA) possui seus submenus específicos.
 *
 * Os submenus com `comingSoon: true` renderizam a página placeholder.
 * Os submenus com `isExternal: true` abrem em nova aba.
 * Os submenus com `isCadastros: true` vão para a página de cadastros.
 */

/**
 * Gera os submenus padrão para SDAI
 * @param {string} tenant - ID do tenant
 * @returns {Array} Lista de submenus
 */
function getSDAISubmenus(tenant) {
  const isShoppingRecife = tenant === 'shopping-recife';
  const isSalvadorNorte = tenant === 'salvador-norte';
  const isEmpresarialRuiBarbosa = tenant === 'empresarial-rui-barbosa';
  const isShoppingGuararapes = tenant === 'shopping-guararapes';
  const isEmpresarialCiceroDias = tenant === 'empresarial-cicero-dias';
  const isEmpresarialKronos = tenant === 'empresarial-kronos';
  const isPlazaShoppingRecife = tenant === 'plaza-shopping-recife';
  const isRioMarKennedy = tenant === 'riomar-kennedy';
  const isRioMarRecife = tenant === 'riomar-recife';
  const isJcpmTradeCenter = tenant === 'jcpm-trade-center';
  const isBeachClass = tenant === 'beach-class';
  const isRioMarAracaju = tenant === 'riomar-aracaju';
  const isTeatroRioMar = tenant === 'teatro-riomar-recife';
  const isSiemens = tenant === 'siemens';
  const isEcourbis = tenant === 'ecourbis';
  const isRadissonVilaOlimpia = tenant === 'radisson-vila-olimpia';
  const isWhiteMartinsCubatao = tenant === 'white-martins-cubatao';
  const isSandoz = tenant === 'sandoz';
  const isGranTowerShopping = tenant === 'gran-tower-shopping';
  // Tenants com funcionalidades de preventivas ativas
  const hasPreventivasActive = isGranTowerShopping || isSandoz || isWhiteMartinsCubatao || isRadissonVilaOlimpia || isEcourbis || isSiemens || isTeatroRioMar || isSalvadorNorte || isEmpresarialRuiBarbosa || isShoppingGuararapes || isEmpresarialCiceroDias || isEmpresarialKronos || isRioMarKennedy || isJcpmTradeCenter || isBeachClass || isShoppingRecife || isPlazaShoppingRecife || isRioMarRecife;
  // Tenants com funcionalidades de corretivas ativas
  const hasCorretivasActive = hasPreventivasActive || isPlazaShoppingRecife || isRioMarRecife || isShoppingRecife || isRioMarAracaju;
  // Tenants com inspeção de lojas desabilitada (Em Breve)
  const hasInspecaoComingSoon = isSalvadorNorte;
  const submenus = [
    {
      id: 'dashboard-inspecao',
      label: 'Dashboard Inspeção Lojas',
      route: `/${tenant}/sdai/dashboard`,
      icon: 'bar-chart',
      comingSoon: hasInspecaoComingSoon ? true : undefined,
    },
    {
      id: 'dashboard-preventivas',
      label: 'Dashboard Preventivas',
      route: `/${tenant}/sdai/preventivas/dashboard`,
      icon: 'activity',
      comingSoon: !hasPreventivasActive,
    },
    {
      id: 'inspecao-lojas',
      label: 'Inspeção Lojas',
      route: `/${tenant}/sdai/inspecao-lojas`,
      icon: 'clipboard-check',
      comingSoon: hasInspecaoComingSoon ? true : undefined,
    },
    {
      id: 'preventivas-area-comum',
      label: 'Preventivas Área Comum',
      route: `/${tenant}/sdai/preventivas/area-comum`,
      icon: 'wrench',
      comingSoon: !hasPreventivasActive,
    },
    {
      id: 'corretivas',
      label: 'Corretivas/Ocorrências',
      route: `/${tenant}/sdai/corretivas`,
      icon: 'alert-triangle',
      comingSoon: !hasCorretivasActive,
    },
    {
      id: 'relatorios',
      label: 'Relatórios',
      route: `/${tenant}/sdai/relatorios`,
      icon: 'file-text',
      comingSoon: !(hasPreventivasActive || hasCorretivasActive),
    },
    {
      id: 'cadastros',
      label: 'Cadastros',
      route: `/${tenant}/sdai/cadastros`,
      icon: 'database',
      isCadastros: true,
    },
  ];

  if (isJcpmTradeCenter || isBeachClass || isTeatroRioMar || isSiemens || isEcourbis || isRadissonVilaOlimpia || isWhiteMartinsCubatao || isSandoz) {
    return submenus.filter((s) => s.id !== 'dashboard-inspecao' && s.id !== 'inspecao-lojas');
  }

  return submenus;
}

/**
 * Gera os submenus padrão para BMS
 * @param {string} tenant - ID do tenant
 * @returns {Array} Lista de submenus
 */
function getBMSSubmenus(tenant) {
  const isRioMarAracaju = tenant === 'riomar-aracaju';
  const isRioMarKennedy = tenant === 'riomar-kennedy';
  const isRioMarRecife = tenant === 'riomar-recife';
  const isJcpmTradeCenter = tenant === 'jcpm-trade-center';
  const isBeachClass = tenant === 'beach-class';
  const isShoppingGuararapes = tenant === 'shopping-guararapes';
  const isSalvadorNorte = tenant === 'salvador-norte';
  const isEcourbis = tenant === 'ecourbis';
  const isMoinhoRecife = tenant === 'moinho-recife';
  const isJanssen = tenant === 'janssen';
  // Tenants com o sistema BMS inteiro "Em Breve"
  const isBMSAllComingSoon = tenant === 'siemens';
  const hasPreventivasBMSActive = isRioMarAracaju || isRioMarKennedy || isRioMarRecife || isJcpmTradeCenter || isShoppingGuararapes || isSalvadorNorte || isEcourbis || isMoinhoRecife || isJanssen;
  const hasCorretivasActive = isRioMarAracaju || isRioMarKennedy || isRioMarRecife || isJcpmTradeCenter || isShoppingGuararapes || isSalvadorNorte || isEcourbis || isMoinhoRecife || isJanssen;
  const hasRelatoriosActive = isRioMarAracaju || isRioMarKennedy || isRioMarRecife || isJcpmTradeCenter || isShoppingGuararapes || isSalvadorNorte || isEcourbis || isMoinhoRecife || isJanssen;
  const hasInspecaoComingSoon = tenant === 'empresarial-cicero-dias' || isBMSAllComingSoon;
  const isCadastrosComingSoon = tenant === 'empresarial-cicero-dias' || isBMSAllComingSoon;

  const submenus = [
    {
      id: 'dashboard-inspecao',
      label: 'Dashboard Inspeção Lojas',
      route: `/${tenant}/bms/dashboard`,
      icon: 'bar-chart',
      comingSoon: hasInspecaoComingSoon,
    },
    {
      id: 'dashboard-preventivas',
      label: 'Dashboard Preventivas',
      route: `/${tenant}/bms/preventivas/dashboard`,
      icon: 'activity',
      comingSoon: !hasPreventivasBMSActive,
    },
    {
      id: 'inspecao-lojas',
      label: 'Inspeção Lojas',
      route: `/${tenant}/bms/inspecao-lojas`,
      icon: 'clipboard-check',
      comingSoon: hasInspecaoComingSoon,
    },
    {
      id: 'preventivas-area-comum',
      label: 'Preventivas Área Comum',
      route: `/${tenant}/bms/preventivas/area-comum`,
      icon: 'wrench',
      comingSoon: !hasPreventivasBMSActive,
    },
    {
      id: 'corretivas',
      label: 'Corretivas/Ocorrências',
      route: `/${tenant}/bms/corretivas`,
      icon: 'alert-triangle',
      comingSoon: !hasCorretivasActive,
    },
    {
      id: 'relatorios',
      label: 'Relatórios',
      route: `/${tenant}/bms/relatorios`,
      icon: 'file-text',
      comingSoon: !hasRelatoriosActive,
    },
    {
      id: 'cadastros',
      label: 'Cadastros',
      route: `/${tenant}/bms/cadastros`,
      icon: 'database',
      isCadastros: true,
      comingSoon: isCadastrosComingSoon,
    },
  ];

  if (isJcpmTradeCenter || isBeachClass || isEcourbis || isMoinhoRecife || isJanssen) {
    return submenus.filter((s) => s.id !== 'dashboard-inspecao' && s.id !== 'inspecao-lojas');
  }

  return submenus;
}

/**
 * Gera os submenus padrão para SCA
 * @param {string} tenant - ID do tenant
 * @returns {Array} Lista de submenus
 */
function getSCASubmenus(tenant) {
  const isRioMarRecife = tenant === 'riomar-recife';
  const isEcourbis = tenant === 'ecourbis';
  const allComingSoon = tenant === 'empresarial-cicero-dias';
  const hasPreventivasSCAActive = isRioMarRecife || isEcourbis;
  const hasCorretivasActive = isRioMarRecife || isEcourbis;
  const hasRelatoriosActive = isRioMarRecife || isEcourbis;

  return [
    {
      id: 'dashboard-preventivas',
      label: 'Dashboard Preventivas',
      route: `/${tenant}/sca/preventivas/dashboard`,
      icon: 'activity',
      comingSoon: !hasPreventivasSCAActive,
    },
    {
      id: 'preventivas-area-comum',
      label: 'Preventivas Área Comum',
      route: `/${tenant}/sca/preventivas/area-comum`,
      icon: 'wrench',
      comingSoon: !hasPreventivasSCAActive,
    },
    {
      id: 'corretivas',
      label: 'Corretivas/Ocorrências',
      route: `/${tenant}/sca/corretivas`,
      icon: 'alert-triangle',
      comingSoon: !hasCorretivasActive,
    },
    {
      id: 'relatorios',
      label: 'Relatórios',
      route: `/${tenant}/sca/relatorios`,
      icon: 'file-text',
      comingSoon: !hasRelatoriosActive,
    },
    {
      id: 'cadastros',
      label: 'Cadastros',
      route: `/${tenant}/sca/cadastros`,
      icon: 'database',
      isCadastros: true,
      comingSoon: allComingSoon,
    },
  ];
}

/**
 * Gera os submenus padrão para CFTV
 * @param {string} tenant - ID do tenant
 * @returns {Array} Lista de submenus
 */
function getCFTVSubmenus(tenant) {
  const isEcourbis = tenant === 'ecourbis';
  const hasPreventivasCFTVActive = isEcourbis;
  const hasCorretivasActive = isEcourbis;
  const hasRelatoriosActive = isEcourbis;

  return [
    {
      id: 'dashboard-preventivas',
      label: 'Dashboard Preventivas',
      route: `/${tenant}/cftv/preventivas/dashboard`,
      icon: 'activity',
      comingSoon: !hasPreventivasCFTVActive,
    },
    {
      id: 'preventivas',
      label: 'Preventivas',
      route: `/${tenant}/cftv/preventivas`,
      icon: 'wrench',
      comingSoon: !hasPreventivasCFTVActive,
    },
    {
      id: 'corretivas',
      label: 'Corretivas/Ocorrências',
      route: `/${tenant}/cftv/corretivas`,
      icon: 'alert-triangle',
      comingSoon: !hasCorretivasActive,
    },
    {
      id: 'relatorios',
      label: 'Relatórios',
      route: `/${tenant}/cftv/relatorios`,
      icon: 'file-text',
      comingSoon: !hasRelatoriosActive,
    },
    {
      id: 'cadastros',
      label: 'Cadastros',
      route: `/${tenant}/cftv/cadastros`,
      icon: 'database',
      isCadastros: true,
      comingSoon: !hasPreventivasCFTVActive,
    },
  ];
}

/**
 * Gera os submenus padrão para o módulo híbrido (BMS / SCA / CFTV)
 * @param {string} tenant - ID do tenant
 * @returns {Array} Lista de submenus
 */
function getHybridBMSSCACFTVSubmenus(tenant) {
  const isEmpresarialCiceroDias = tenant === 'empresarial-cicero-dias';
  const hasActive = isEmpresarialCiceroDias;

  return [
    {
      id: 'dashboard-preventivas',
      label: 'Dashboard Preventivas',
      route: `/${tenant}/bms-sca-cftv/preventivas/dashboard`,
      icon: 'activity',
      comingSoon: !hasActive,
    },
    {
      id: 'preventivas-area-comum',
      label: 'Preventivas Área Comum',
      route: `/${tenant}/bms-sca-cftv/preventivas/area-comum`,
      icon: 'wrench',
      comingSoon: !hasActive,
    },
    {
      id: 'corretivas',
      label: 'Corretivas/Ocorrências',
      route: `/${tenant}/bms-sca-cftv/corretivas`,
      icon: 'alert-triangle',
      comingSoon: !hasActive,
    },
    {
      id: 'relatorios',
      label: 'Relatórios',
      route: `/${tenant}/bms-sca-cftv/relatorios`,
      icon: 'file-text',
      comingSoon: !hasActive,
    },
    {
      id: 'cadastros',
      label: 'Cadastros',
      route: `/${tenant}/bms-sca-cftv/cadastros`,
      icon: 'database',
      isCadastros: true,
      comingSoon: !hasActive,
    },
  ];
}

/**
 * Retorna a configuração de menus para um tenant específico.
 * @param {string} tenant - ID do tenant (ex: 'riomar-recife')
 * @returns {Array} Array de sistemas com seus submenus
 */
export function getMenuConfig(tenant) {
  const configs = {
    'riomar-recife': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
      { id: 'bms', label: 'BMS', icon: 'cpu', submenus: getBMSSubmenus(tenant) },
      { id: 'sca', label: 'SCA', icon: 'shield', submenus: getSCASubmenus(tenant) },
    ],
    'riomar-kennedy': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
      { id: 'bms', label: 'BMS', icon: 'cpu', submenus: getBMSSubmenus(tenant) },
    ],
    'shopping-recife': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
    ],
    'shopping-guararapes': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
      { id: 'bms', label: 'BMS', icon: 'cpu', submenus: getBMSSubmenus(tenant) },
    ],
    'riomar-aracaju': [
      { id: 'bms', label: 'BMS', icon: 'cpu', submenus: getBMSSubmenus(tenant) },
    ],
    'salvador-norte': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
      { id: 'bms', label: 'BMS', icon: 'cpu', submenus: getBMSSubmenus(tenant) },
    ],
    'empresarial-rui-barbosa': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
    ],
    'empresarial-cicero-dias': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
      { id: 'bms-sca-cftv', label: 'BMS / SCA / CFTV', icon: 'layers', submenus: getHybridBMSSCACFTVSubmenus(tenant) },
    ],
    'empresarial-kronos': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
    ],
    'plaza-shopping-recife': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
    ],
    'jcpm-trade-center': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
      { id: 'bms', label: 'BMS', icon: 'cpu', submenus: getBMSSubmenus(tenant) },
    ],
    'beach-class': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
    ],
    'teatro-riomar-recife': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
    ],
    'moinho-recife': [
      { id: 'bms', label: 'BMS', icon: 'cpu', submenus: getBMSSubmenus(tenant) },
    ],
    'gran-tower-shopping': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
    ],
    'siemens': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
      { id: 'bms', label: 'BMS', icon: 'cpu', submenus: getBMSSubmenus(tenant) },
    ],
    'ecourbis': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
      { id: 'bms', label: 'BMS', icon: 'cpu', submenus: getBMSSubmenus(tenant) },
      { id: 'cftv', label: 'CFTV', icon: 'video', submenus: getCFTVSubmenus(tenant) },
      { id: 'sca', label: 'SCA', icon: 'shield', submenus: getSCASubmenus(tenant) },
    ],
    'radisson-vila-olimpia': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
    ],
    'white-martins-cubatao': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
    ],
    'park-embu-ii': [
      {
        id: 'corretivas',
        label: 'Corretivas',
        icon: 'layers',
        submenus: [
          {
            id: 'corretivas-ocorrencias',
            label: 'Corretivas/Ocorrências',
            route: `/${tenant}/corretivas`,
            icon: 'alert-triangle',
          },
          {
            id: 'relatorios',
            label: 'Relatórios',
            route: `/${tenant}/corretivas/relatorios`,
            icon: 'file-text',
          },
          {
            id: 'cadastros',
            label: 'Cadastros',
            route: `/${tenant}/corretivas/cadastros`,
            icon: 'database',
            isCadastros: true,
          },
        ],
      },
    ],
    'tv-globo-sp': [
      {
        id: 'corretivas',
        label: 'Corretivas',
        icon: 'layers',
        submenus: [
          {
            id: 'corretivas-ocorrencias',
            label: 'Corretivas/Ocorrências',
            route: `/${tenant}/corretivas`,
            icon: 'alert-triangle',
          },
          {
            id: 'relatorios',
            label: 'Relatórios',
            route: `/${tenant}/corretivas/relatorios`,
            icon: 'file-text',
          },
          {
            id: 'cadastros',
            label: 'Cadastros',
            route: `/${tenant}/corretivas/cadastros`,
            icon: 'database',
            isCadastros: true,
          },
        ],
      },
    ],
    'janssen': [
      { id: 'bms', label: 'BMS', icon: 'cpu', submenus: getBMSSubmenus(tenant) },
    ],
    'sandoz': [
      { id: 'sdai', label: 'SDAI', icon: 'flame', submenus: getSDAISubmenus(tenant) },
    ],
  };

  return configs[tenant] || [];
}

/**
 * Retorna a primeira rota disponível para um tenant.
 * Usado para redirecionar após seleção de cliente.
 * @param {string} tenant - ID do tenant
 * @returns {string} Rota do primeiro submenu disponível
 */
export function getDefaultRoute(tenant) {
  const menus = getMenuConfig(tenant);
  if (menus.length > 0 && menus[0].submenus.length > 0) {
    const activeSubmenu = menus[0].submenus.find((s) => !s.comingSoon);
    return activeSubmenu ? activeSubmenu.route : menus[0].submenus[0].route;
  }
  return `/${tenant}`;
}
