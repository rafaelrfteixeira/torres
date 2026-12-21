const express = require('express');
const router = express.Router();
const publicPortalController = require('../controllers/publicPortal.controller');
const { isAuthenticated } = require('../middlewares/auth.middleware');

/**
 * Rotas do Portal Público de Clientes
 *
 * Públicas (acesso exclusivo via token único do cliente, sem login):
 *   GET /api/public/portal/:token              → Metadados públicos do cliente
 *   GET /api/public/portal/:token/data/:module → Proxy dos dados do módulo
 *
 * Administrativa (exige login Microsoft 365 da equipe TorresCx):
 *   GET /api/public/portal/admin/links         → Lista tokens/URLs de todos os clientes
 */

router.get('/admin/links', isAuthenticated, publicPortalController.listPortalLinks);
router.get('/:token', publicPortalController.getClientInfo);
router.get('/:token/data/:module', publicPortalController.getModuleData);

module.exports = router;
