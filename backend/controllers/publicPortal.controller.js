/**
 * publicPortal.controller.js — Controller dos Portais Públicos de Clientes
 *
 * Endpoints públicos (somente leitura) autenticados exclusivamente por token
 * único do cliente, consumindo diretamente os dados do APP (Microsoft Graph API:
 * SharePoint Lists + Excel) via App-Only Client Credentials (sem login do cliente
 * e sem webhooks externos).
 */

const { getAppAccessToken } = require('../config/authConfig');
const { getPortalClientByToken, getPortalLinksSummary } = require('../config/clientPortal');
const preventivasController = require('./preventivas.controller');
const checklistsController = require('./checklists.controller');
const corretivasController = require('./corretivas.controller');

// Cache em memória por (tenantSlug + moduleId + filtros) para reduzir chamadas à Graph API
const _portalCache = new Map();
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutos

/**
 * Executa um controller interno do APP com token App-Only sem precisar de sessão HTTP.
 */
function invokeAppController(handler, { accessToken, tenantSlug, tenantConfig, query = {} }) {
  return new Promise((resolve, reject) => {
    const mockReq = {
      session: { accessToken },
      tenantSlug,
      tenantConfig,
      query,
      params: {},
      body: {},
    };

    let statusCode = 200;
    const mockRes = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        if (statusCode >= 400 || (payload && payload.success === false)) {
          const err = new Error(payload?.message || payload?.error || `HTTP ${statusCode}`);
          err.statusCode = statusCode;
          return reject(err);
        }
        return resolve(payload?.data ?? payload);
      },
    };

    Promise.resolve(
      handler(mockReq, mockRes, (err) => {
        if (err) reject(err);
      })
    ).catch(reject);
  });
}

/**
 * GET /api/public/portal/:token
 * Retorna apenas os metadados públicos seguros do cliente (nome, logo, módulos).
 */
const getClientInfo = (req, res) => {
  const { token } = req.params;
  const client = getPortalClientByToken(token);

  if (!client) {
    return res.status(404).json({
      success: false,
      message: 'Portal não encontrado ou link inválido.',
    });
  }

  return res.json({
    success: true,
    data: {
      id: client.tenantSlug,
      name: client.name,
      region: client.region,
      logo: client.logo,
      modules: client.modules,
    },
  });
};

/**
 * GET /api/public/portal/:token/data/:module
 * Consulta diretamente os dados do APP (SharePoint Lists + Excel via Microsoft Graph).
 */
const getModuleData = async (req, res) => {
  const { token, module: moduleId } = req.params;
  const refresh = req.query.refresh === 'true';

  const client = getPortalClientByToken(token);
  if (!client) {
    return res.status(404).json({
      success: false,
      message: 'Portal não encontrado ou link inválido.',
    });
  }

  const moduleMeta = client.modules.find((m) => m.id === moduleId);
  if (!moduleMeta) {
    return res.status(404).json({
      success: false,
      message: `Módulo "${moduleId}" não habilitado para este cliente.`,
    });
  }

  const mesParam = req.query.mes ? String(req.query.mes) : String(new Date().getMonth() + 1);
  const anoParam = req.query.ano ? String(req.query.ano) : String(new Date().getFullYear());

  const cacheKey =
    moduleMeta.category === 'preventivas'
      ? `${client.tenantSlug}:${moduleId}:${mesParam}:${anoParam}`
      : `${client.tenantSlug}:${moduleId}`;

  const cached = _portalCache.get(cacheKey);
  if (!refresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return res.json({
      success: true,
      cached: true,
      cachedAt: new Date(cached.timestamp).toISOString(),
      data: cached.data,
    });
  }

  try {
    const accessToken = await getAppAccessToken();
    let payload;

    if (moduleMeta.category === 'preventivas') {
      payload = await invokeAppController(preventivasController.getDashboardStatus, {
        accessToken,
        tenantSlug: client.tenantSlug,
        tenantConfig: client.tenantConfig,
        query: {
          sistema: moduleMeta.system,
          mes: mesParam,
          ano: anoParam,
        },
      });
    } else if (moduleMeta.category === 'lojas') {
      payload = await invokeAppController(checklistsController.listReport, {
        accessToken,
        tenantSlug: client.tenantSlug,
        tenantConfig: client.tenantConfig,
        query: {
          checklist_type: moduleMeta.system,
        },
      });
    } else if (moduleMeta.category === 'executivo') {
      const effectiveConfig = {
        ...client.tenantConfig,
        listaCorretivas:
          client.tenantConfig.listaCorretivas ||
          client.tenantConfig.listaCorretivasBms ||
          client.tenantConfig.listaCorretivasSca ||
          client.tenantConfig.listaCorretivasCftv,
      };
      payload = await invokeAppController(corretivasController.getCorretivas, {
        accessToken,
        tenantSlug: client.tenantSlug,
        tenantConfig: effectiveConfig,
      });
    }

    const now = Date.now();
    _portalCache.set(cacheKey, { data: payload, timestamp: now });

    return res.json({
      success: true,
      cached: false,
      cachedAt: new Date(now).toISOString(),
      data: payload,
    });
  } catch (error) {
    console.error(`❌ [PublicPortal] Erro ao consultar ${cacheKey} via Graph API:`, error.message);

    if (cached) {
      return res.json({
        success: true,
        cached: true,
        stale: true,
        cachedAt: new Date(cached.timestamp).toISOString(),
        data: cached.data,
      });
    }

    const msg = error.message || '';
    const isPermissionError =
      error.statusCode === 401 ||
      error.statusCode === 403 ||
      /403|401|Authorization_RequestDenied|Access denied|unauthorized|Forbidden/i.test(msg);

    return res.status(isPermissionError ? 403 : 502).json({
      success: false,
      message: isPermissionError
        ? 'Permissão App-Only no Microsoft Entra ID necessária (Application: Sites.Read.All e Files.Read.All com Admin Consent).'
        : 'Não foi possível carregar os dados diretamente do SharePoint no momento.',
    });
  }
};

/**
 * GET /api/public/portal/admin/links
 * Lista os links de acesso público de todos os clientes (somente usuários autenticados).
 */
const listPortalLinks = (_req, res) => {
  return res.json({
    success: true,
    data: getPortalLinksSummary(),
  });
};

module.exports = {
  getClientInfo,
  getModuleData,
  listPortalLinks,
};
