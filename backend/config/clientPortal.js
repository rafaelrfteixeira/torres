/**
 * clientPortal.js — Configuração dos Portais Públicos por Cliente
 *
 * Cada cliente possui um `publicToken` único e não previsível para acesso
 * exclusivo ao seu dashboard (sem acesso ao restante da aplicação e sem login).
 *
 * Os módulos disponíveis e os dados vêm diretamente das configurações do APP
 * em `tenants.js` (SharePoint Lists + Excel via Microsoft Graph API), sem
 * dependência de webhooks externos.
 */

const { shoppings } = require('./tenants');

const MODULE_DEFINITIONS = [
  {
    id: 'preventivas-sdai',
    label: 'Preventivas SDAI',
    category: 'preventivas',
    system: 'sdai',
    isEnabled: (t) => Boolean(t.excelPreventivasUrl),
  },
  {
    id: 'preventivas-bms',
    label: 'Preventivas BMS',
    category: 'preventivas',
    system: 'bms',
    isEnabled: (t) => Boolean(t.excelPreventivasBmsUrl),
  },
  {
    id: 'preventivas-sca',
    label: 'Preventivas SCA',
    category: 'preventivas',
    system: 'sca',
    isEnabled: (t) => Boolean(t.excelPreventivasScaUrl),
  },
  {
    id: 'preventivas-cftv',
    label: 'Preventivas CFTV',
    category: 'preventivas',
    system: 'cftv',
    isEnabled: (t) => Boolean(t.excelPreventivasCftvUrl),
  },
  {
    id: 'preventivas-bms-sca-cftv',
    label: 'Preventivas BMS / SCA / CFTV',
    category: 'preventivas',
    system: 'bms-sca-cftv',
    isEnabled: (t) => Boolean(t.excelPreventivasBmsScaCftvUrl),
  },
  {
    id: 'lojas-sdai',
    label: 'Vistoria de Lojas (SDAI)',
    category: 'lojas',
    system: 'sdai',
    isEnabled: (t) => Boolean(t.listaSDAI),
  },
  {
    id: 'lojas-bms',
    label: 'Vistoria de Lojas (BMS)',
    category: 'lojas',
    system: 'bms',
    isEnabled: (t) => Boolean(t.listaBMS),
  },
  {
    id: 'executivo-os',
    label: 'Relatório Executivo (OS)',
    category: 'executivo',
    system: 'os',
    isEnabled: (t) =>
      Boolean(
        t.listaCorretivas ||
          t.listaCorretivasBms ||
          t.listaCorretivasSca ||
          t.listaCorretivasCftv ||
          t.listaCorretivasBmsScaCftv
      ),
  },
];

const PUBLIC_TOKENS = {
  'riomar-recife': 'riomar-recife-8f3c91a4d7e2',
  'riomar-kennedy': 'riomar-kennedy-4b7e20c9f1a6',
  'shopping-recife': 'shopping-recife-6d1a83f5c0e4',
  'shopping-guararapes': 'shopping-guararapes-3e9b52d8a7c1',
  'riomar-aracaju': 'riomar-aracaju-7c4f19b2e8d3',
  'salvador-norte': 'salvador-norte-2a8d64f0c5b9',
  'empresarial-rui-barbosa': 'empresarial-rui-barbosa-9e1c47a3b6d0',
  'empresarial-cicero-dias': 'empresarial-cicero-dias-5b3f82e1d9a4',
  'empresarial-kronos': 'empresarial-kronos-1d7a94c6e2f8',
  'plaza-shopping-recife': 'plaza-shopping-recife-8c2e50b7f4a1',
  'jcpm-trade-center': 'jcpm-trade-center-4f6b18d3a9c5',
  'beach-class': 'beach-class-0a9e35c7b1d6',
  'teatro-riomar-recife': 'teatro-riomar-recife-6f2d81a4e9c3',
  'moinho-recife': 'moinho-recife-45bc68423bee',
  'gran-tower-shopping': 'gran-tower-shopping-78f30e19fd0a',
  'siemens': 'siemens-3c7b59e2d1a8',
  'ecourbis': 'ecourbis-5d8a24f7c1e9',
  'radisson-vila-olimpia': 'radisson-vila-olimpia-7e3c90b5a2f4',
  'white-martins-cubatao': 'white-martins-cubatao-2b6f48d1e7c0',
  'park-embu-ii': 'park-embu-ii-f520249385bf',
  'tv-globo-sp': 'tv-globo-sp-a5cd3bfb6271',
  'janssen': 'janssen-3f355d1899b7',
  'sandoz': 'sandoz-9a4e17c3f6b2',
};

// Índice reverso token -> tenantSlug para lookup O(1)
const tokenToTenant = new Map();
for (const [tenantSlug, token] of Object.entries(PUBLIC_TOKENS)) {
  if (token) {
    tokenToTenant.set(token, tenantSlug);
  }
}

function getEnabledModulesForTenant(tenant) {
  return MODULE_DEFINITIONS.filter((m) => m.isEnabled(tenant)).map(
    ({ id, label, category, system }) => ({ id, label, category, system })
  );
}

/**
 * Resolve as informações públicas seguras do cliente a partir do token.
 * Retorna null caso o token não exista.
 */
function getPortalClientByToken(token) {
  if (!token || typeof token !== 'string') return null;

  const tenantSlug = tokenToTenant.get(token.trim());
  if (!tenantSlug) return null;

  const tenant = shoppings[tenantSlug];
  if (!tenant) return null;

  return {
    tenantSlug,
    name: tenant.name,
    region: tenant.region || 'Nordeste',
    logo: tenant.logo || '',
    tenantConfig: tenant,
    modules: getEnabledModulesForTenant(tenant),
  };
}

/**
 * Lista os links configurados para uso administrativo interno.
 */
function getPortalLinksSummary() {
  return Object.entries(PUBLIC_TOKENS)
    .filter(([tenantSlug]) => Boolean(shoppings[tenantSlug]))
    .map(([tenantSlug, publicToken]) => ({
      tenantSlug,
      name: shoppings[tenantSlug].name,
      publicToken,
      portalPath: `/portal/${publicToken}`,
      modules: getEnabledModulesForTenant(shoppings[tenantSlug]).map((m) => m.id),
    }));
}

module.exports = {
  MODULE_DEFINITIONS,
  getPortalClientByToken,
  getPortalLinksSummary,
};
