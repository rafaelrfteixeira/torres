/**
 * preventivas.controller.js — Controller de Preventivas Área Comum
 *
 * Handlers:
 *   GET  /api/preventivas/dispositivos  → Lista dispositivos da Matriz Mestra (Excel)
 *   POST /api/preventivas/salvar        → Orquestração completa (Excel + Histórico + OS Condicional)
 *
 * Integra com Microsoft Graph API para:
 *   - Ler planilha Excel (Matriz Mestra) via download + parse local
 *   - Atualizar célula "Realizado <ano>" via Excel API
 *   - Criar itens em Microsoft Lists (Histórico e Corretivas)
 */

const { getGraphClient } = require('../services/graphClient');
const XLSX = require('xlsx');
const {
  MESES_MAP,
  encodeSharingUrl,
  downloadExcelViaGraph,
  findRealizadoColumnIndex,
  calcularStatusDispositivo,
  parseMatrizMestra,
} = require('../services/matrizMestraService');

// -------------------------------------------------
// Cache em memória para Matriz Mestra (chave: `${excelUrl}:${ano}`)
// -------------------------------------------------
const _preventivasCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos

function clearPreventivasCacheForUrl(excelUrl) {
  if (!excelUrl) return;
  for (const key of _preventivasCache.keys()) {
    if (key === excelUrl || key.startsWith(`${excelUrl}:`)) {
      _preventivasCache.delete(key);
    }
  }
}

// =====================================================
// Cache de Site ID e List IDs (compartilhado entre handlers)
// =====================================================
let _cachedSiteId = null;
const _listIdCache = new Map();

async function resolveSharePointIds(graphClient, targetListName) {
  const { SHAREPOINT_HOSTNAME, SHAREPOINT_SITE_PATH } = process.env;

  if (!SHAREPOINT_HOSTNAME || !SHAREPOINT_SITE_PATH || !targetListName) {
    throw new Error(
      '⚠️  Variáveis SharePoint não configuradas ou nome da lista ausente. ' +
      'Preencha SHAREPOINT_HOSTNAME e SHAREPOINT_SITE_PATH no .env.'
    );
  }

  if (!_cachedSiteId) {
    console.log(`🔍 [Preventivas] Resolvendo Site ID: ${SHAREPOINT_HOSTNAME}:${SHAREPOINT_SITE_PATH}`);
    const site = await graphClient
      .api(`/sites/${SHAREPOINT_HOSTNAME}:${SHAREPOINT_SITE_PATH}`)
      .get();
    _cachedSiteId = site.id;
    console.log(`✅ [Preventivas] Site ID: ${_cachedSiteId}`);
  }

  if (!_listIdCache.has(targetListName)) {
    console.log(`🔍 [Preventivas] Resolvendo List ID: "${targetListName}"`);
    const allLists = await graphClient
      .api(`/sites/${_cachedSiteId}/lists`)
      .get();

    const targetClean = targetListName.trim().toLowerCase();
    const found = (allLists.value || []).find((l) => {
      const disp = (l.displayName || '').trim().toLowerCase();
      const nm = (l.name || '').trim().toLowerCase();
      return (
        disp === targetClean ||
        nm === targetClean ||
        disp === `cc-${targetClean}` ||
        `cc-${disp}` === targetClean
      );
    });

    if (!found) {
      const available = (allLists.value || [])
        .map((l) => `"${l.displayName}" (name: ${l.name})`)
        .join('\n  ');
      throw new Error(
        `Lista "${targetListName}" não encontrada.\nListas disponíveis:\n  ${available}`
      );
    }

    _listIdCache.set(targetListName, found.id);
    console.log(`✅ [Preventivas] List ID: "${found.displayName}" → ${found.id}`);
  }

  return { siteId: _cachedSiteId, listId: _listIdCache.get(targetListName) };
}

function resolveSistemaConfig(tenantConfig, sistemaRaw) {
  const sistema = String(sistemaRaw || 'sdai').toLowerCase();
  const isBMS = sistema === 'bms';
  const isSCA = sistema === 'sca';
  const isCFTV = sistema === 'cftv';
  const isHibrido = sistema === 'bms-sca-cftv';

  const excelUrl = isHibrido
    ? tenantConfig.excelPreventivasBmsScaCftvUrl
    : (isCFTV
      ? tenantConfig.excelPreventivasCftvUrl
      : (isSCA
        ? tenantConfig.excelPreventivasScaUrl
        : (isBMS
          ? (tenantConfig.excelPreventivasBmsUrl || tenantConfig.excelPreventivasUrl)
          : tenantConfig.excelPreventivasUrl)));

  const listaHistorico = isHibrido
    ? tenantConfig.listaHistoricoPreventivasBmsScaCftv
    : (isCFTV
      ? tenantConfig.listaHistoricoPreventivasCftv
      : (isSCA
        ? tenantConfig.listaHistoricoPreventivasSca
        : (isBMS
          ? (tenantConfig.listaHistoricoPreventivasBms || tenantConfig.listaHistoricoPreventivas)
          : tenantConfig.listaHistoricoPreventivas)));

  const listaCorretivas = isHibrido
    ? (tenantConfig.listaCorretivasBmsScaCftv || tenantConfig.listaCorretivas)
    : (isCFTV
      ? (tenantConfig.listaCorretivasCftv || tenantConfig.listaCorretivas)
      : (isSCA
        ? (tenantConfig.listaCorretivasSca || tenantConfig.listaCorretivas)
        : (isBMS
          ? (tenantConfig.listaCorretivasBms || tenantConfig.listaCorretivas)
          : tenantConfig.listaCorretivas)));

  return { sistema, isBMS, isSCA, isCFTV, isHibrido, excelUrl, listaHistorico, listaCorretivas };
}

function formatHybridLocalizacao(d) {
  if (!d) return '';
  const desc = String(d.descricao || '').trim();
  const pav = String(d.pavimento || '').trim();
  const parts = [];
  const pushUnique = (val) => {
    if (!val) return;
    const lower = val.toLowerCase();
    if (!parts.some((p) => p.toLowerCase() === lower)) parts.push(val);
  };
  pushUnique(desc);
  if (pav && pav !== 'Área Comum') pushUnique(pav);
  return parts.join(' - ');
}

function resolveSpecificDeviceSystem(sistemaBase, sistemaDispositivo, tipoDispositivo) {
  const s = String(sistemaBase || 'sdai').toLowerCase();
  if (s !== 'bms-sca-cftv') return s;

  const explicit = String(sistemaDispositivo || '').trim().toLowerCase();
  if (explicit === 'cftv' || explicit === 'sca' || explicit === 'bms') return explicit;

  const tipo = String(tipoDispositivo || '').trim().toLowerCase();
  if (tipo.includes('cftv') || tipo.includes('câmera') || tipo.includes('camera')) return 'cftv';
  if (tipo.includes('sca') || tipo.includes('acesso') || tipo.includes('catraca') || tipo.includes('leitora')) return 'sca';
  if (tipo.includes('bms') || tipo.includes('automa') || tipo.includes('fancoil') || tipo.includes('ilumina') || tipo.includes('medi')) return 'bms';
  return 'bms';
}

// =====================================================
// HANDLER: GET /api/preventivas/dispositivos
// =====================================================
const getDispositivos = async (req, res, next) => {
  try {
    const accessToken = req.session?.accessToken;
    if (!accessToken) {
      return res.status(401).json({ success: false, message: 'Usuário não autenticado.' });
    }

    const tenantConfig = req.tenantConfig;
    const { sistema, excelUrl } = resolveSistemaConfig(tenantConfig, req.query.sistema || req.body?.sistema);

    if (!excelUrl) {
      return res.status(400).json({
        success: false,
        message: `Planilha de preventivas (${sistema.toUpperCase()}) não configurada para o tenant "${req.tenantSlug}".`,
      });
    }

    const anoParam = parseInt(req.query.ano, 10) || new Date().getFullYear();
    const cacheKey = `${excelUrl}:${anoParam}`;

    // Cache (ignorado se query.refresh for true)
    const refresh = req.query.refresh === 'true';
    if (refresh) {
      _preventivasCache.delete(cacheKey);
    }
    const cached = _preventivasCache.get(cacheKey);
    if (!refresh && cached && (Date.now() - cached.timestamp) < CACHE_TTL_MS) {
      console.log(`⚡ [Preventivas] Retornando ${cached.data.length} dispositivos do cache (${anoParam})`);
      // Recalcular status pois o mês/ano pode ter mudado
      const now = new Date();
      const dispositivos = cached.data.map((d) => ({
        ...d,
        status: calcularStatusDispositivo(d.realizado, d.mesNumero, anoParam, now),
      }));

      // Filtrar: apenas pendentes e atrasados com mês programado válido (não realizados, não futuros, não cabeçalhos)
      const filtered = dispositivos.filter((d) => d.mesNumero > 0 && (d.status === 'pendente' || d.status === 'atrasado'));

      return res.json({ success: true, data: filtered });
    }

    // Download e parse da Matriz Mestra (Excel é a fonte da verdade oficial para o cronograma e realizações)
    const { buffer } = await downloadExcelViaGraph(accessToken, excelUrl);
    const { dispositivos, colMap } = parseMatrizMestra(buffer, anoParam);

    // Salvar no cache (todos, inclusive realizados, para permitir revalidação e filtros)
    _preventivasCache.set(cacheKey, {
      data: dispositivos,
      realizadoColIndex: colMap.realizado,
      timestamp: Date.now(),
    });

    // Filtrar: apenas pendentes e atrasados com mês programado válido (exclui realizados, futuros e cabeçalhos)
    const filtered = dispositivos.filter((d) => d.mesNumero > 0 && (d.status === 'pendente' || d.status === 'atrasado'));

    const totalAtrasados = filtered.filter((d) => d.status === 'atrasado').length;
    const totalPendentes = filtered.filter((d) => d.status === 'pendente').length;
    console.log(`📤 [Preventivas] Retornando ${filtered.length} dispositivos (${totalAtrasados} atrasados, ${totalPendentes} pendentes do mês atual) de ${dispositivos.length} total`);

    res.json({ success: true, data: filtered });
  } catch (error) {
    console.error('❌ [Preventivas] Erro ao buscar dispositivos:', error.message);
    next(error);
  }
};

// =====================================================
// HANDLER: POST /api/preventivas/salvar
// =====================================================
const salvar = async (req, res, next) => {
  try {
    const accessToken = req.session?.accessToken;
    if (!accessToken) {
      return res.status(401).json({ success: false, message: 'Usuário não autenticado.' });
    }

    const tenantConfig = req.tenantConfig;
    const tenantSlug = req.tenantSlug;
    const formData = req.body;
    const graphClient = getGraphClient(accessToken);

    const {
      sistema,
      isBMS,
      isSCA,
      isCFTV,
      isHibrido,
      excelUrl,
      listaHistorico,
      listaCorretivas,
    } = resolveSistemaConfig(tenantConfig, formData.sistema || req.query.sistema);

    const devSistema = resolveSpecificDeviceSystem(sistema, formData.sistemaDispositivo, formData.tipoDispositivo);
    const devIsBMS = devSistema === 'bms';
    const devIsSCA = devSistema === 'sca';
    const devIsCFTV = devSistema === 'cftv';

    console.log('\n🚀 [Preventivas] Iniciando orquestração de salvamento...');
    console.log(`   Tenant: ${tenantSlug} | Sistema: ${sistema.toUpperCase()}`);
    console.log(`   Dispositivo: ${formData.descricao} (TAG: ${formData.tag})`);
    console.log(`   Status: ${formData.statusInspecao}`);

    // Competência (mês/ano) da execução — define tanto a validação de duplicidade quanto a coluna Realizado <ano> no Excel
    let compMes = new Date().getMonth() + 1;
    let compAno = new Date().getFullYear();
    if (formData.dataExecucao) {
      if (/^\d{4}-\d{2}-\d{2}/.test(formData.dataExecucao.trim())) {
        const [y, m] = formData.dataExecucao.trim().split('-');
        compAno = parseInt(y, 10);
        compMes = parseInt(m, 10);
      } else if (/^\d{2}\/\d{2}\/\d{4}/.test(formData.dataExecucao.trim())) {
        const [, m, y] = formData.dataExecucao.trim().split('/');
        compAno = parseInt(y, 10);
        compMes = parseInt(m, 10);
      } else {
        const d = new Date(formData.dataExecucao);
        if (!isNaN(d.getTime())) {
          compMes = d.getMonth() + 1;
          compAno = d.getFullYear();
        }
      }
    }

    // Tenants com `preventivasChaveTag` (ex.: descrições repetidas na Matriz Mestra) identificam o
    // dispositivo pela TAG (Pavimento + Laço) e só marcam o Excel DEPOIS de validar a duplicidade,
    // evitando "sim" na planilha sem registro correspondente no List.
    const chaveTag = Boolean(tenantConfig.preventivasChaveTag);

    // =========================================================
    // PASSO 1: Atualizar planilha Excel — "Realizado <compAno>" → "sim"
    // =========================================================
    const executarPasso1Excel = async () => {
    console.log(`\n📝 [Passo 1] Atualizando Excel — Realizado ${compAno}...`);
    try {
      if (excelUrl) {
        const sharingToken = encodeSharingUrl(excelUrl);
        const baseUrl = 'https://graph.microsoft.com/v1.0';

        // Resolver qual índice de coluna corresponde ao ano compAno (evita sobrescrever coluna de outro ano)
        let targetColIndex = _preventivasCache.get(`${excelUrl}:${compAno}`)?.realizadoColIndex;
        if (targetColIndex === undefined) {
          try {
            const { buffer } = await downloadExcelViaGraph(accessToken, excelUrl);
            const parsedForYear = parseMatrizMestra(buffer, compAno);
            targetColIndex = parsedForYear.colMap.realizado;
          } catch (resolveColErr) {
            console.warn(`   ⚠️ Não foi possível validar coluna Realizado ${compAno} via download:`, resolveColErr.message);
            if (formData.realizadoColIndex !== undefined && formData.realizadoColIndex !== null && formData.realizadoColIndex >= 0) {
              targetColIndex = formData.realizadoColIndex;
            }
          }
        }

        if (targetColIndex === undefined || targetColIndex === null || targetColIndex < 0) {
          console.warn(`   ⚠️ Coluna "Realizado ${compAno}" não localizada na planilha. Pulando atualização do Excel para evitar gravar no ano errado.`);
          return;
        }

        // Resolver driveItem
        const driveItemRes = await fetch(`${baseUrl}/shares/${sharingToken}/driveItem`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'Prefer': 'redeemSharingLink',
          },
        });

        if (driveItemRes.ok) {
          const driveItem = await driveItemRes.json();
          const driveId = driveItem.parentReference?.driveId;
          const itemId = driveItem.id;

          if (driveId && itemId && formData.rowIndex !== undefined) {
            // A linha no Excel (1-indexed para a API). rowIndex já é 0-indexed da planilha.
            // A Excel API usa endereço A1, com linhas 1-indexed.
            const excelRow = formData.rowIndex + 1; // +1 porque Excel é 1-indexed
            const colLetter = getColumnLetter(targetColIndex);

            const cellAddress = `${colLetter}${excelRow}`;
            console.log(`   📍 Célula alvo: ${cellAddress}`);

            // Obter a primeira worksheet dinamicamente para evitar erro de itemAt(index=0)
            console.log('🔍 [Passo 1] Buscando worksheets da planilha...');
            const worksheetsRes = await fetch(`${baseUrl}/drives/${driveId}/items/${itemId}/workbook/worksheets`, {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
            });

            if (!worksheetsRes.ok) {
              const errText = await worksheetsRes.text();
              throw new Error(`Falha ao obter worksheets do Excel: [${worksheetsRes.status}] ${errText}`);
            }

            const worksheetsData = await worksheetsRes.json();
            const firstWorksheet = worksheetsData.value?.[0];
            if (!firstWorksheet) {
              throw new Error('Nenhuma aba encontrada na planilha do Excel.');
            }

            const sheetId = firstWorksheet.id;
            console.log(`   📄 Aba ativa: "${firstWorksheet.name}" (ID: ${sheetId})`);

            // Criar sessão de workbook para atualização usando o ID da aba correto
            const updateUrl = `${baseUrl}/drives/${driveId}/items/${itemId}/workbook/worksheets/${sheetId}/range(address='${cellAddress}')`;

            const patchRes = await fetch(updateUrl, {
              method: 'PATCH',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                values: [['sim']],
              }),
            });

            if (patchRes.ok) {
              console.log(`   ✅ Excel atualizado: ${cellAddress} = "sim"`);
              clearPreventivasCacheForUrl(excelUrl);
            } else {
              const errBody = await patchRes.text();
              console.warn(`   ⚠️  Falha ao atualizar Excel [${patchRes.status}]: ${errBody}`);
            }
          }
        }
      }
    } catch (excelErr) {
      console.warn('   ⚠️  Erro no Passo 1 (Excel):', excelErr.message);
      // Não bloqueia o fluxo — continua com os próximos passos
    } finally {
      clearPreventivasCacheForUrl(excelUrl);
    }
    };

    // Comportamento padrão (demais tenants): atualiza o Excel antes da validação de duplicidade
    if (!chaveTag) {
      await executarPasso1Excel();
    }

    // =========================================================
    // PASSO 2: Compor o Log de Checklist em JSON string
    // =========================================================
    console.log('\n📝 [Passo 2] Compondo Log de Checklist...');
    const checklistLog = JSON.stringify(formData.checklist || []);
    console.log(`   📋 Log: ${checklistLog.substring(0, 200)}...`);

    // =========================================================
    // PASSO 3: Salvar registro no List de Histórico de Preventivas
    // =========================================================
    console.log('\n📝 [Passo 3] Salvando registro no List de Histórico...');
    if (!listaHistorico) {
      throw new Error(`Lista de Histórico de Preventivas (${sistema.toUpperCase()}) não configurada para o tenant "${tenantSlug}".`);
    }

    const { siteId, listId: historicoListId } = await resolveSharePointIds(graphClient, listaHistorico);

    // -------------------------------------------------------------
    // VALIDAÇÃO DE DUPLICIDADE: Evitar múltiplas execuções no mesmo mês
    // -------------------------------------------------------------

    const targetTag = (formData.tag || '').trim().toUpperCase();
    const targetDesc = (formData.localizacao || formData.descricao || '').trim().toUpperCase();

    console.log(`🔍 [Passo 3] Verificando duplicidade para "${targetTag || targetDesc}" em ${compMes}/${compAno}...`);
    try {
      let existingItems = [];
      let nextLink = null;

      const firstPage = await graphClient
        .api(`/sites/${siteId}/lists/${historicoListId}/items`)
        .expand('fields')
        .top(500)
        .get();

      existingItems = firstPage.value || [];
      nextLink = firstPage['@odata.nextLink'] || null;

      let pageCount = 1;
      while (nextLink && pageCount < 50) {
        pageCount++;
        const nextPage = await graphClient.api(nextLink).get();
        existingItems = existingItems.concat(nextPage.value || []);
        nextLink = nextPage['@odata.nextLink'] || null;
      }
      const duplicate = existingItems.find((item) => {
        const f = item.fields || {};
        const itemTag = (f.Title || f.TAG || '').trim().toUpperCase();
        const itemDesc = (f.Localizacao || f.Ponto || f.Descricao || '').trim().toUpperCase();

        const rawDateStr = f.Data_Execucao || f.Created;
        if (!rawDateStr) return false;

        let itemMes = 0;
        let itemAno = 0;
        if (typeof rawDateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawDateStr.trim())) {
          const [y, m] = rawDateStr.trim().split('-');
          itemAno = parseInt(y, 10);
          itemMes = parseInt(m, 10);
        } else {
          const d = new Date(rawDateStr);
          if (!isNaN(d.getTime())) {
            itemMes = d.getMonth() + 1;
            itemAno = d.getFullYear();
          }
        }

        const isSameComp = itemMes === compMes && itemAno === compAno;
        if (!isSameComp) return false;

        // Duplicidade:
        // - Híbrido (BMS/SCA/CFTV): valida combinação TAG + Localização/Descrição (pois TAG/NVR pode repetir em pavimentos distintos)
        // - BMS, SCA e CFTV: confere preferencialmente por TAG única
        // - SDAI: por descrição única (ou TAG quando `preventivasChaveTag` estiver ativo)
        if (isHibrido && targetTag) {
          const sameTag = itemTag ? targetTag === itemTag : false;
          if (!sameTag) return false;
          if (targetDesc && itemDesc) {
            return itemDesc === targetDesc || itemDesc.includes(targetDesc) || targetDesc.includes(itemDesc);
          }
          return true;
        }
        if ((isBMS || isSCA || isCFTV || (chaveTag && targetTag !== 'TAG-N/A')) && targetTag) {
          return itemTag ? targetTag === itemTag : false;
        }
        return targetDesc && itemDesc && (itemDesc === targetDesc);
      });

      if (duplicate) {
        console.warn(`⚠️ [Preventivas] Dispositivo "${targetTag || targetDesc}" JÁ POSSUI inspeção registrada na competência ${compMes}/${compAno} (ID: ${duplicate.id}). Bloqueando inserção.`);
        clearPreventivasCacheForUrl(excelUrl);
        return res.status(409).json({
          success: false,
          code: 'DUPLICATE_INSPECTION',
          message: `Este dispositivo (${formData.tag || formData.descricao}) já foi inspecionado nesta competência (${compMes}/${compAno}).`,
          data: {
            historicoId: duplicate.id,
            osVinculada: duplicate.fields?.OS_Vinculada || null,
          },
        });
      }
    } catch (checkErr) {
      console.warn('⚠️ [Preventivas] Falha ao verificar duplicidade no SharePoint:', checkErr.message);
    }

    // Tenants com chave por TAG: só marca o Excel após passar na validação de duplicidade
    if (chaveTag) {
      await executarPasso1Excel();
    }

    const toIsoDate = (dateStr) => {
      const now = new Date();
      const parts = new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(now);

      const y = parts.find((p) => p.type === 'year')?.value;
      const m = parts.find((p) => p.type === 'month')?.value;
      const d = parts.find((p) => p.type === 'day')?.value;
      const hh = parts.find((p) => p.type === 'hour')?.value || '12';
      const mm = parts.find((p) => p.type === 'minute')?.value || '00';
      const ss = parts.find((p) => p.type === 'second')?.value || '00';
      const timePart = `T${hh}:${mm}:${ss}-03:00`;

      if (!dateStr) return `${y}-${m}-${d}${timePart}`;
      if (dateStr.includes('T')) return dateStr;

      let isoFormattedDate = dateStr;
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr.trim())) {
        const [dd, mmVal, yyyy] = dateStr.trim().split('/');
        isoFormattedDate = `${yyyy}-${mmVal}-${dd}`;
      }

      if (/^\d{4}-\d{2}-\d{2}$/.test(isoFormattedDate.trim())) {
        return `${isoFormattedDate.trim()}${timePart}`;
      }

      return dateStr;
    };

    // Mapear campos do formulário para colunas do List
    const historicoFields = {
      Title: formData.tag || '',
      Localizacao: formData.localizacao || formData.descricao || '',
      Data_Execucao: toIsoDate(formData.dataExecucao),
      Tipo_Dispositivo: formData.tipoDispositivo || (devIsBMS ? 'Painel de Automação de Iluminação' : (devIsSCA ? 'Dispositivo de Controle de Acesso (SCA)' : (devIsCFTV ? 'Câmera / Dispositivo CFTV' : 'Detector de Fumaça'))),
      Status_Inspecao: formData.statusInspecao || 'Funcionando',
      Log_Checklist: checklistLog || '[]',
      OS_Vinculada: '',
      Observacoes_Gerais: formData.observacoesGerais || '',
      Tecnico_Responsavel: formData.tecnicoResponsavel || '',
      Horario_Inicio: formData.horarioInicio || '',
      Horario_Termino: formData.horarioTermino || '',
      Total_Horas: formData.totalHoras || '',
    };

    // Incluir apenas se tiverem valor (evita erro em colunas Choice/Text opcionais)
    if (formData.gravidadeFalha) {
      historicoFields.Gravidade_Falha = formData.gravidadeFalha;
    }
    if (formData.descricaoDefeito) {
      historicoFields.Descricao_Defeito = formData.descricaoDefeito;
    }

    let historicoResult;
    try {
      historicoResult = await graphClient
        .api(`/sites/${siteId}/lists/${historicoListId}/items`)
        .post({ fields: historicoFields });
    } catch (histErr) {
      console.error('❌ [Passo 3] Erro ao salvar no Histórico:', histErr.message);
      if (histErr.body) console.error('   Body erro:', JSON.stringify(histErr.body));
      try {
        console.log('🔍 [Preventivas] Buscando colunas da lista de Histórico para depuração...');
        const cols = await graphClient.api(`/sites/${siteId}/lists/${historicoListId}/columns`).get();
        console.log('📋 Colunas da lista de Histórico (TESTE_PREVENTIVAS_APP):');
        (cols.value || []).forEach(c => {
          console.log(`   - "${c.displayName}" (nome interno: "${c.name}")`);
        });
      } catch (colErr) {
        console.error('   ⚠️ Falha ao buscar colunas de histórico:', colErr.message);
      }
      throw histErr;
    }

    const historicoItemId = historicoResult.id;
    console.log(`   ✅ Histórico salvo. ID: ${historicoItemId}`);

    // Salvar mídias na biblioteca do SharePoint e renderizar nas colunas Imagem_1 / Imagem_2
    const anoAtual = new Date().getFullYear();
    const slugClean = (tenantSlug || 'tenant').toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const sistemaClean = (devSistema || sistema || 'sdai').toLowerCase().replace(/[^a-z0-9_-]/g, '_');

    let img1Name = formData.imagem1 ? `${slugClean}_${sistemaClean}_${anoAtual}_Hist_${historicoItemId}_Foto_01.jpg` : null;
    let img2Name = formData.imagem2 ? `${slugClean}_${sistemaClean}_${anoAtual}_Hist_${historicoItemId}_Foto_02.jpg` : null;

    let img1DriveData = null;
    let img2DriveData = null;

    if (formData.imagem1) {
      img1DriveData = await uploadImageToDrive(graphClient, siteId, img1Name, formData.imagem1);
    }
    if (formData.imagem2) {
      img2DriveData = await uploadImageToDrive(graphClient, siteId, img2Name, formData.imagem2);
    }

    if (img1DriveData || img2DriveData) {
      await updateImageColumnsWithDrive(graphClient, siteId, historicoListId, historicoItemId, img1DriveData, img2DriveData);
    }

    // =========================================================
    // PASSO 4: Condicional — Abrir OS Corretiva (se falha ou sem acesso)
    // =========================================================
    let osVinculada = '';
    const statusLower = (formData.statusInspecao || '').toLowerCase();
    const temFalha = statusLower.includes('defeito') || statusLower.includes('falha');
    const semAcesso = statusLower.includes('sem acesso');
    const checklistTemNao = (formData.checklist || []).some(
      (item) => item.status === 'nao' || item.status === 'não'
    );

    if (temFalha || semAcesso || checklistTemNao) {
      console.log('\n⚠️  [Passo 4] Falha/Sem Acesso detectado — Abrindo OS Corretiva...');

      if (listaCorretivas) {
        try {
          const { listId: corretivaListId } = await resolveSharePointIds(graphClient, listaCorretivas);

          const sistemaNome = devIsCFTV ? 'CFTV' : (devIsSCA ? 'SCA' : (devIsBMS ? 'BMS' : 'SDAI'));
          let osTitulo = '';
          if (semAcesso) {
            osTitulo = `[${sistemaNome}] Preventiva Sem Acesso - Dispositivo: ${formData.descricao || formData.tag}`;
          } else {
            osTitulo = `[${sistemaNome}] Falha na Preventiva - Dispositivo: ${formData.descricao || formData.tag}`;
          }

          // Mapear gravidade para prioridade
          const prioridadeMap = {
            'baixa': 'Baixa',
            'media': 'Normal',
            'média': 'Normal',
            'alta': 'Alta',
            'critica': 'Crítico',
            'crítica': 'Crítico',
          };
          const prioridade = prioridadeMap[(formData.gravidadeFalha || '').toLowerCase()] || 'Normal';

          let categoriaOS = devIsCFTV
            ? 'CFTV - Circuito Fechado de TV'
            : (devIsSCA
              ? 'SCA - Sistema de Controle de Acesso'
              : (devIsBMS ? 'BMS - Sistema de Automação Predial' : 'SDAI - Sistema Detecção Alarme Incêndio'));
          try {
            const cols = await graphClient.api(`/sites/${siteId}/lists/${corretivaListId}/columns`).get();
            const catCol = (cols.value || []).find(c => c.name === 'field_3' || (c.displayName || '').toLowerCase() === 'categoria');
            if (catCol?.choice?.choices?.length) {
              const choices = catCol.choice.choices;
              if (devIsCFTV) {
                const cftvChoice = choices.find(c => c.toUpperCase().includes('CFTV') || c.toUpperCase().includes('CAMERA') || c.toUpperCase().includes('CÂMERA'));
                if (cftvChoice) categoriaOS = cftvChoice;
              } else if (devIsSCA) {
                const scaChoice = choices.find(c => c.toUpperCase().includes('SCA') || c.toUpperCase().includes('ACESSO'));
                if (scaChoice) categoriaOS = scaChoice;
              } else if (devIsBMS) {
                const bmsChoice = choices.find(c => c.toUpperCase().includes('BMS') || c.toUpperCase().includes('AUTOMAÇÃO') || c.toUpperCase().includes('AUTOMACAO'));
                if (bmsChoice) categoriaOS = bmsChoice;
              } else {
                const sdaiChoice = choices.find(c => c.toUpperCase().includes('SDAI') || c.toUpperCase().includes('INCÊNDIO') || c.toUpperCase().includes('INCENDIO'));
                if (sdaiChoice) categoriaOS = sdaiChoice;
              }
            }
          } catch (colErr) {
            // mantém categoriaOS padrão
          }

          const corretivaFields = {
            Title: osTitulo,
            field_7: toIsoDate(formData.dataExecucao),                                 // Data relatada (dateTime ISO)
            field_2: 'Preventiva Mensal',                                             // Solicitante (choice)
            field_4: formData.descricaoDefeito || `Falha detectada durante preventiva do dispositivo ${formData.descricao}`, // Descrição do problema
            field_3: categoriaOS,                                                     // Categoria (choice)
            field_5: prioridade,                                                      // Prioridade (choice)
            field_6: 'Pendente',                                                      // Status (choice)
          };

          const osResult = await graphClient
            .api(`/sites/${siteId}/lists/${corretivaListId}/items`)
            .post({ fields: corretivaFields });

          osVinculada = osResult.id || '';
          console.log(`   ✅ OS Corretiva aberta. ID: ${osVinculada}`);

          // Preencher o campo numérico "OS" (field_0) na própria Ordem Corretiva
          if (osVinculada) {
            try {
              console.log(`   🔢 Preenchendo campo OS (field_0) com o número: ${osVinculada}...`);
              await graphClient
                .api(`/sites/${siteId}/lists/${corretivaListId}/items/${osVinculada}/fields`)
                .update({ field_0: Number(osVinculada) });
              console.log('   ✅ Campo OS (field_0) atualizado com sucesso!');
            } catch (fieldErr) {
              console.warn('   ⚠️ Erro ao atualizar campo OS (field_0):', fieldErr.message);
            }
          }

          // Salvar mídias da OS Corretiva na biblioteca do SharePoint e renderizar nas colunas
          if (osVinculada) {
            let osImg1Name = formData.imagem1 ? `${slugClean}_${sistemaClean}_${anoAtual}_OS_${osVinculada}_Foto_01.jpg` : null;
            let osImg2Name = formData.imagem2 ? `${slugClean}_${sistemaClean}_${anoAtual}_OS_${osVinculada}_Foto_02.jpg` : null;

            let osImg1DriveData = null;
            let osImg2DriveData = null;

            if (formData.imagem1) {
              osImg1DriveData = await uploadImageToDrive(graphClient, siteId, osImg1Name, formData.imagem1);
            }
            if (formData.imagem2) {
              osImg2DriveData = await uploadImageToDrive(graphClient, siteId, osImg2Name, formData.imagem2);
            }

            if (osImg1DriveData || osImg2DriveData) {
              await updateImageColumnsWithDrive(graphClient, siteId, corretivaListId, osVinculada, osImg1DriveData, osImg2DriveData);
            }
          }

          // Atualizar retroativamente o campo OS_Vinculada no Histórico
          if (osVinculada && historicoItemId) {
            console.log(`   🔗 Vinculando OS ${osVinculada} ao Histórico ${historicoItemId}...`);
            await graphClient
              .api(`/sites/${siteId}/lists/${historicoListId}/items/${historicoItemId}/fields`)
              .update({ OS_Vinculada: String(osVinculada) });
            console.log('   ✅ OS vinculada ao histórico com sucesso.');
          }
        } catch (osErr) {
          console.error('   ❌ Erro ao abrir OS Corretiva:', osErr.message);
          try {
            console.log('🔍 [Preventivas] Buscando colunas da lista de Corretivas para depuração...');
            const cols = await graphClient.api(`/sites/${siteId}/lists/${corretivaListId}/columns`).get();
            console.log('📋 Colunas da lista de Corretivas:');
            (cols.value || []).forEach(c => {
              console.log(`   - "${c.displayName}" (nome interno: "${c.name}")`);
            });
          } catch (colErr) {
            console.error('   ⚠️ Falha ao buscar colunas para debug:', colErr.message);
          }
          // Não bloqueia — a preventiva já foi salva
        }
      } else {
        console.warn('   ⚠️  Lista de Corretivas não configurada para este tenant.');
      }
    } else {
      console.log('\n✅ [Passo 4] Sem falhas — OS Corretiva não necessária.');
    }

    // =========================================================
    // RESPOSTA
    // =========================================================
    console.log('\n🎉 [Preventivas] Orquestração concluída com sucesso!');

    clearPreventivasCacheForUrl(excelUrl);
    clearPreventivasCacheForUrl(tenantConfig.excelPreventivasUrl);

    res.status(201).json({
      success: true,
      message: osVinculada
        ? 'Preventiva salva e OS Corretiva aberta com sucesso!'
        : 'Preventiva salva com sucesso!',
      data: {
        historicoId: historicoItemId,
        osVinculada: osVinculada || null,
      },
    });
  } catch (error) {
    console.error('❌ [Preventivas] Erro na orquestração:', error.message);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: `Erro da Graph API: ${error.message}`,
        code: error.code,
      });
    }

    next(error);
  }
};

/**
 * GET /api/preventivas/debug-columns
 * Endpoint auxiliar para ver as colunas de qualquer lista no SharePoint.
 */
const debugColumns = async (req, res, next) => {
  try {
    const accessToken = req.session?.accessToken;
    if (!accessToken) {
      return res.status(401).json({ success: false, message: 'Usuário não autenticado.' });
    }

    const tenantConfig = req.tenantConfig;
    const targetListName = req.query.list || tenantConfig.listaCorretivas;

    if (!targetListName) {
      return res.status(400).json({ success: false, message: 'Lista não configurada para o tenant.' });
    }

    const graphClient = getGraphClient(accessToken);
    const { siteId, listId } = await resolveSharePointIds(graphClient, targetListName);

    const columnsResponse = await graphClient
      .api(`/sites/${siteId}/lists/${listId}/columns`)
      .get();

    const columns = columnsResponse.value.map(col => ({
      displayName: col.displayName,
      internalName: col.name,
      type: col.text ? 'text' : col.boolean ? 'boolean' : col.number ? 'number' : col.dateTime ? 'dateTime' : col.choice ? 'choice' : 'other',
    }));

    res.json({ success: true, list: targetListName, columns });
  } catch (error) {
    console.error('❌ Erro no debug-columns:', error.message);
    next(error);
  }
};

/**
 * Extrai o conteúdo base64 bruto de um data URL (remove o cabeçalho data:image/jpeg;base64,)
 */
function getRawBase64(dataUrl) {
  if (!dataUrl) return null;
  if (dataUrl.includes(',')) {
    return dataUrl.split(',')[1];
  }
  return dataUrl;
}

/**
 * Extrai o caminho relativo no servidor a partir da webUrl retornada pelo SharePoint Drive API
 */
function getServerRelativeUrlFromWebUrl(webUrl) {
  if (!webUrl) return null;
  try {
    const url = new URL(webUrl);
    return decodeURIComponent(url.pathname);
  } catch (e) {
    return null;
  }
}

/**
 * Faz o upload da imagem para a Biblioteca de Mídia do SharePoint (/PreventivasImages)
 * e retorna o ID e caminhos relativos exatos extraídos da webUrl oficial do SharePoint.
 */
async function uploadImageToDrive(graphClient, siteId, fileName, base64Data) {
  const rawBase64 = getRawBase64(base64Data);
  if (!rawBase64) return null;

  const imageBuffer = Buffer.from(rawBase64, 'base64');
  console.log(`   📤 Salvando ${fileName} na biblioteca de mídia do SharePoint...`);

  try {
    const driveItem = await graphClient
      .api(`/sites/${siteId}/drive/root:/PreventivasImages/${fileName}:/content`)
      .put(imageBuffer);

    console.log(`   ✅ Imagem salva no Drive: ${driveItem.name} (ID: ${driveItem.id})`);

    const sharepointHostname = process.env.SHAREPOINT_HOSTNAME || 'torrescx.sharepoint.com';
    const serverUrl = `https://${sharepointHostname}`;
    const serverRelativeUrl = getServerRelativeUrlFromWebUrl(driveItem.webUrl) || `${process.env.SHAREPOINT_SITE_PATH || '/sites/Manutencao'}/Shared%20Documents/PreventivasImages/${encodeURIComponent(fileName)}`;

    console.log(`   📍 Caminho relativo real extraído: ${serverRelativeUrl}`);

    return {
      id: driveItem.id,
      fileName: fileName,
      serverUrl: serverUrl,
      serverRelativeUrl: serverRelativeUrl,
    };
  } catch (err) {
    console.warn(`   ⚠️ Erro ao salvar imagem no Drive para renderização:`, err.message);
    return null;
  }
}

/**
 * Atualiza as colunas de Imagem (Imagem_1 e Imagem_2) do item com o objeto JSON de Thumbnail nativo do SharePoint.
 */
async function updateImageColumnsWithDrive(graphClient, siteId, listId, itemId, img1Data, img2Data) {
  const fieldsUpdate = {};

  if (img1Data) {
    fieldsUpdate.Imagem_1 = JSON.stringify({
      type: 'thumbnail',
      fileName: img1Data.fileName,
      nativeFile: {},
      fieldName: 'Imagem_1',
      serverUrl: img1Data.serverUrl,
      serverRelativeUrl: img1Data.serverRelativeUrl,
      id: img1Data.id,
    });
  }

  if (img2Data) {
    fieldsUpdate.Imagem_2 = JSON.stringify({
      type: 'thumbnail',
      fileName: img2Data.fileName,
      nativeFile: {},
      fieldName: 'Imagem_2',
      serverUrl: img2Data.serverUrl,
      serverRelativeUrl: img2Data.serverRelativeUrl,
      id: img2Data.id,
    });
  }

  if (Object.keys(fieldsUpdate).length === 0) return;

  console.log(`   🖼️ Renderizando imagens nas colunas Imagem_1 / Imagem_2 do item ${itemId}...`);
  try {
    await graphClient
      .api(`/sites/${siteId}/lists/${listId}/items/${itemId}/fields`)
      .update(fieldsUpdate);
    console.log('   ✅ Colunas de imagem configuradas com sucesso! As thumbnails serão renderizadas no SharePoint.');
  } catch (err) {
    console.error('   ❌ Falha ao vincular thumbnails às colunas:', err.message);
  }
}

// =====================================================
// HANDLER: GET /api/preventivas/dashboard-status
// =====================================================
const getDashboardStatus = async (req, res, next) => {
  try {
    const accessToken = req.session?.accessToken;
    if (!accessToken) {
      return res.status(401).json({ success: false, message: 'Usuário não autenticado.' });
    }

    const tenantConfig = req.tenantConfig;
    const {
      sistema,
      isBMS,
      isSCA,
      isCFTV,
      isHibrido,
      excelUrl,
      listaHistorico,
      listaCorretivas,
    } = resolveSistemaConfig(tenantConfig, req.query.sistema);

    if (!excelUrl) {
      return res.status(400).json({
        success: false,
        message: `Planilha de preventivas (${sistema.toUpperCase()}) não configurada para o tenant "${req.tenantSlug}".`,
      });
    }

    const mesParam = parseInt(req.query.mes, 10);
    const mesAtual = (mesParam >= 1 && mesParam <= 12) ? mesParam : (new Date().getMonth() + 1);
    const anoParam = parseInt(req.query.ano, 10) || new Date().getFullYear();

    // 1. Download e parse Matriz Mestra para o ano selecionado (Invalida o cache para garantir dados frescos)
    clearPreventivasCacheForUrl(excelUrl);
    const { buffer } = await downloadExcelViaGraph(accessToken, excelUrl);
    const { dispositivos: todosDispositivos } = parseMatrizMestra(buffer, anoParam);

    // DEPURAÇÃO DE URLS DO SHAREPOINT LIST
    if (listaHistorico) {
      try {
        const graphClient = getGraphClient(accessToken);
        const { siteId, listId } = await resolveSharePointIds(graphClient, listaHistorico);
        const listMeta = await graphClient.api(`/sites/${siteId}/lists/${listId}`).select('webUrl').get();
        console.log(`📎 [SharePointDebug] webUrl de Preventivas (${sistema.toUpperCase()}): "${listMeta.webUrl}"`);
      } catch (err) {
        console.error(`📎 [SharePointDebug] Erro ao obter webUrl de Preventivas:`, err.message);
      }
    }
    if (listaCorretivas) {
      try {
        const graphClient = getGraphClient(accessToken);
        const { siteId, listId } = await resolveSharePointIds(graphClient, listaCorretivas);
        const listMeta = await graphClient.api(`/sites/${siteId}/lists/${listId}`).select('webUrl').get();
        console.log(`📎 [SharePointDebug] webUrl de Corretivas: "${listMeta.webUrl}"`);
      } catch (err) {
        console.error(`📎 [SharePointDebug] Erro ao obter webUrl de Corretivas:`, err.message);
      }
    }

    // 2. Tentar buscar histórico de inspeções do SharePoint se a lista estiver configurada
    // Mapear por Descrição Exata (primário) e TAG (secundário) -> arrays de logs ordenados por data mais recente
    let logsPorDesc = new Map();
    let logsPorTag = new Map();

    if (listaHistorico) {
      try {
        const graphClient = getGraphClient(accessToken);
        const { siteId, listId } = await resolveSharePointIds(graphClient, listaHistorico);
        let allItems = [];
        let nextLink = null;

        const firstPage = await graphClient
          .api(`/sites/${siteId}/lists/${listId}/items`)
          .expand('fields')
          .top(500)
          .get();

        allItems = firstPage.value || [];
        nextLink = firstPage['@odata.nextLink'] || null;

        let pageCount = 1;
        while (nextLink && pageCount < 50) {
          pageCount++;
          const nextPage = await graphClient.api(nextLink).get();
          allItems = allItems.concat(nextPage.value || []);
          nextLink = nextPage['@odata.nextLink'] || null;
        }

        allItems.forEach((item) => {
          const f = item.fields || {};
          const titleTag = (f.Title || f.TAG || '').trim();
          const descField = (f.Localizacao || f.Ponto || f.Descricao || f.Title || f.TAG || '').trim();

          const tagKey = titleTag.toUpperCase();
          const descKey = descField.toUpperCase();
          if (!tagKey && !descKey) return;

          let dataExec = '-';
          let mesLog = 0;
          let anoLog = 0;
          let timestamp = 0;

          if (f.Data_Execucao || f.Created) {
            const rawDateStr = f.Data_Execucao || f.Created;
            let dataFormatada = '-';
            let horaFormatada = '-';

            if (typeof rawDateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDateStr.trim())) {
              const [yyyy, mm, dd] = rawDateStr.trim().split('-');
              dataFormatada = `${dd}/${mm}/${yyyy}`;
              mesLog = parseInt(mm, 10);
              anoLog = parseInt(yyyy, 10);
              horaFormatada = f.Horario_Termino || f.Hora_Fim || '12:00';
              timestamp = new Date(`${rawDateStr.trim()}T12:00:00-03:00`).getTime();
            } else {
              const d = new Date(rawDateStr);
              if (!isNaN(d.getTime())) {
                timestamp = d.getTime();
                dataFormatada = d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
                horaFormatada = f.Horario_Termino || f.Hora_Fim || d.toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: 'America/Sao_Paulo',
                });

                const parts = new Intl.DateTimeFormat('pt-BR', {
                  year: 'numeric',
                  month: 'numeric',
                  timeZone: 'America/Sao_Paulo',
                }).formatToParts(d);

                const mPart = parts.find((p) => p.type === 'month');
                const yPart = parts.find((p) => p.type === 'year');
                if (mPart) mesLog = parseInt(mPart.value, 10);
                if (yPart) anoLog = parseInt(yPart.value, 10);
              }
            }

            dataExec = `${dataFormatada} às ${horaFormatada}`;
          }

          let logChecklist = [];
          const rawChecklist = f.Log_Checklist || f.Checklist || f.Itens_Checklist || f.Respostas_Checklist || f.LogChecklist || f.Respostas || f.Checklist_JSON || null;

          if (rawChecklist) {
            try {
              let parsed = typeof rawChecklist === 'string' ? JSON.parse(rawChecklist) : rawChecklist;
              if (typeof parsed === 'string') {
                try { parsed = JSON.parse(parsed); } catch (e2) {}
              }
              if (Array.isArray(parsed)) {
                logChecklist = parsed;
              } else if (parsed && typeof parsed === 'object') {
                logChecklist = parsed.items || parsed.checklist || parsed.respostas || [parsed];
              }
            } catch (e) {
              console.warn(`⚠️ [PreventivasController] Erro ao parsear Log_Checklist para ${descKey || tagKey}:`, e.message);
            }
          }

          const obj = {
            id: item.id,
            tag: titleTag,
            descricao: descField,
            statusPonto: f.Status_Ponto || f.Status_Inspecao || 'Funcionando',
            dataUltimoTeste: dataExec,
            timestamp,
            mesLog,
            anoLog,
            executor: f.Tecnico_Responsavel || f.Executor || 'Técnico TorresCx',
            logChecklist,
            foto1Url: f.Imagem_1 || f.Foto_1_URL || null,
            foto2Url: f.Imagem_2 || f.Foto_2_URL || null,
            osVinculadaId: f.OS_Vinculada || f.OS_Vinculada_ID || '',
            observacoes: f.Observacoes_Gerais || f.Observacoes || '',
          };

          if (descKey) {
            if (!logsPorDesc.has(descKey)) logsPorDesc.set(descKey, []);
            logsPorDesc.get(descKey).push(obj);
          }
          if (tagKey) {
            if (!logsPorTag.has(tagKey)) logsPorTag.set(tagKey, []);
            logsPorTag.get(tagKey).push(obj);
          }
        });

        // Ordenar os logs por timestamp decrescente (do mais recente para o mais antigo)
        logsPorDesc.forEach((arr) => arr.sort((a, b) => b.timestamp - a.timestamp));
        logsPorTag.forEach((arr) => arr.sort((a, b) => b.timestamp - a.timestamp));

      } catch (hErr) {
        console.warn('⚠️ [PreventivasDashboard] Não foi possível carregar histórico do SharePoint:', hErr.message);
      }
    }

    // 3. Processar dispositivos e calcular status global e mensal
    const now = new Date();
    const mesAtualReal = now.getMonth() + 1;
    const anoAtualReal = now.getFullYear();

    const dispositivosProcessados = todosDispositivos.map((d, index) => {
      const usaChaveTag = isBMS || isSCA || isCFTV || isHibrido || Boolean(tenantConfig.preventivasChaveTag);
      const tag = usaChaveTag
        ? (d.rawTag || d.tag || ((d.pavimento && d.laco) ? `${d.pavimento} ${d.laco}` : (d.laco || d.descricao || `TAG-${index + 1}`)))
        : ((d.pavimento && d.laco) ? `${d.pavimento} ${d.laco}` : (d.laco || d.descricao || `TAG-${index + 1}`));
      const tagKey = tag.trim().toUpperCase();
      const descKey = (d.descricao || '').trim().toUpperCase();
      const hybridLocKey = isHibrido ? formatHybridLocalizacao(d).trim().toUpperCase() : '';

      // Busca prioritária: para BMS, SCA, CFTV e tenants com chave por TAG busca por Tag única;
      // no híbrido desambigua também pela localização (Descrição - Pavimento) quando houver múltiplas ocorrências da mesma TAG
      let logsDoAtivo = [];
      if (isHibrido && tagKey) {
        const tagCandidates = logsPorTag.get(tagKey) || [];
        if (hybridLocKey) {
          logsDoAtivo = tagCandidates.filter((l) => {
            const lDesc = (l.descricao || '').trim().toUpperCase();
            return lDesc === hybridLocKey || (descKey && lDesc === descKey);
          });
        }
        if (logsDoAtivo.length === 0 && tagCandidates.length === 1 && !hybridLocKey) {
          logsDoAtivo = tagCandidates;
        }
      } else if (usaChaveTag && tagKey) {
        logsDoAtivo = logsPorTag.get(tagKey) || [];
      } else if (descKey) {
        logsDoAtivo = logsPorDesc.get(descKey) || [];
        if (logsDoAtivo.length === 0) {
          for (const [k, arr] of logsPorDesc.entries()) {
            if (k.includes(descKey) || descKey.includes(k)) {
              logsDoAtivo = arr;
              break;
            }
          }
        }
      }
      if (logsDoAtivo.length === 0 && !isBMS && !isSCA && !isCFTV && !isHibrido) {
        logsDoAtivo = logsPorTag.get(tagKey) || [];
      }

      // Log correspondente ao mês programado do dispositivo (linha da Matriz Mestra)
      const logNoMesSelecionado = logsDoAtivo.find(
        (l) => l.mesLog === d.mesNumero && (anoParam ? l.anoLog === anoParam : true)
      ) || (logsDoAtivo.length > 0 ? logsDoAtivo[0] : null);

      // Execução no mês da competência selecionada:
      // O status de realização no ano selecionado vem da coluna "Realizado <anoParam>" do Excel (marcação 'sim')
      const realizadoNoMes = Boolean(d.realizado);

      // Realização global (em qualquer momento da base do ano selecionado)
      const realizadoGeral = d.realizado;

      const statusCalculado = calcularStatusDispositivo(realizadoNoMes, d.mesNumero, anoParam, now);

      return {
        id: index + 1,
        rowIndex: d.rowIndex,
        tag,
        rawTag: d.rawTag || d.tag,
        descricao: d.descricao,
        localizacao: d.descricao || d.pavimento || '',
        tipo: d.tipo || (isHibrido ? 'BMS / SCA / CFTV' : (isBMS ? 'Medição' : (isSCA ? 'Controle de Acesso' : (isCFTV ? 'CFTV' : 'Dispositivo de Incêndio')))),
        laco: (isBMS || isSCA || isCFTV || isHibrido) ? (d.laco || '') : (d.laco || 'LAÇO 01'),
        pavimento: d.pavimento || 'Área Comum',
        mesMantencao: d.mesMantencao || '-',
        mesNumero: d.mesNumero,
        realizado: realizadoNoMes,
        realizadoGeral,
        status: statusCalculado,
        statusPonto: realizadoNoMes
          ? (logNoMesSelecionado ? logNoMesSelecionado.statusPonto : 'Funcionando')
          : 'Pendente',
        ultimoTeste: realizadoNoMes
          ? (logNoMesSelecionado ? logNoMesSelecionado.dataUltimoTeste : 'Executado (Matriz Mestra)')
          : 'Aguardando realização',
        executor: realizadoNoMes
          ? (logNoMesSelecionado ? logNoMesSelecionado.executor : 'Técnico Responsável')
          : '-',
        logChecklist: realizadoNoMes
          ? (logNoMesSelecionado ? logNoMesSelecionado.logChecklist : [])
          : [],
        osVinculadaId: realizadoNoMes ? (logNoMesSelecionado ? logNoMesSelecionado.osVinculadaId : '') : '',
        observacoes: realizadoNoMes ? (logNoMesSelecionado ? logNoMesSelecionado.observacoes : '') : '',
      };
    });

    // 4. KPIs Globais da Base Completa (Todos os meses 1..12)
    const totalBaseGeral = dispositivosProcessados.length;
    const totalInspecionadoGeral = dispositivosProcessados.filter((d) => d.realizadoGeral).length;
    const percentualInspecionadoGeral = totalBaseGeral > 0
      ? Number(((totalInspecionadoGeral / totalBaseGeral) * 100).toFixed(1))
      : 0;

    const pendenciasForaPrazoGeral = dispositivosProcessados.filter((d) => {
      if (d.realizadoGeral || d.mesNumero <= 0) return false;
      if (anoParam < anoAtualReal) return true;
      if (anoParam > anoAtualReal) return false;
      return d.mesNumero < mesAtualReal;
    }).length;

    const totalNoPrazoGeral = totalBaseGeral - pendenciasForaPrazoGeral;
    const aderenciaGeral = totalBaseGeral > 0
      ? Number(((totalNoPrazoGeral / totalBaseGeral) * 100).toFixed(1))
      : 100;

    // 5. KPIs da Competência Selecionada (Ex: Mês 7 - Julho)
    const dispositivosDoMes = dispositivosProcessados.filter((d) => d.mesNumero === mesAtual);
    const metaMes = dispositivosDoMes.length;
    const totalInspecionadoMes = dispositivosDoMes.filter((d) => d.realizado).length;
    const pendenciasMes = metaMes - totalInspecionadoMes;
    const percentualInspecionadoMes = metaMes > 0
      ? Number(((totalInspecionadoMes / metaMes) * 100).toFixed(1))
      : 0;

    const aderenciaMes = metaMes > 0
      ? Number(((totalInspecionadoMes / metaMes) * 100).toFixed(1))
      : 100;

    console.log(`\n======================================================`);
    console.log(`📊 [DashboardDebug] COMPETÊNCIA SELECIONADA: Mês ${mesAtual}/${anoParam}`);
    console.log(`   Total de Dispositivos no Mês: ${metaMes}`);
    console.log(`   Inspecionados (Sim no Excel ou Log no Mês): ${totalInspecionadoMes}`);
    console.log(`   Pendências no Mês (Não/Vazio no Excel): ${pendenciasMes}`);
    console.log(`--- Amostra dos primeiros 15 dispositivos de Mês ${mesAtual} ---`);
    dispositivosDoMes.slice(0, 15).forEach((d, idx) => {
      console.log(`   #${idx + 1} TAG="${d.tag}" | Desc="${d.descricao}" | RealizadoInMonth=${d.realizado} (ExcelRealizadoRaw="${d.realizadoRaw}") | Status=${d.status}`);
    });
    console.log(`======================================================\n`);

    const tiposUnicos = [...new Set(dispositivosProcessados.map((d) => d.tipo).filter(Boolean))].sort();

    res.json({
      success: true,
      data: {
        kpis: {
          // KPIs Globais (Base de Dados)
          totalBaseGeral,
          totalInspecionadoGeral,
          percentualInspecionadoGeral,
          aderenciaGeral,
          pendenciasForaPrazoGeral,

          // KPIs do Mês Selecionado
          metaMes,
          totalInspecionadoMes,
          percentualInspecionadoMes,
          aderenciaMes,
          pendenciasMes,

          // Retrocompatibilidade
          metaMesFallback: metaMes || totalBaseGeral,
          totalInspecionado: totalInspecionadoMes,
          percentualInspecionado: percentualInspecionadoMes,
          aderencia: aderenciaMes,
          pendenciasForaPrazo: pendenciasForaPrazoGeral,
        },
        dispositivos: dispositivosProcessados,
        tiposUnicos,
      },
    });
  } catch (error) {
    console.error('❌ [PreventivasDashboard] Erro ao carregar status do dashboard:', error.message);
    next(error);
  }
};

const inspectExcel = async (req, res, next) => {
  try {
    const accessToken = req.session?.accessToken;
    if (!accessToken) {
      return res.status(401).json({ success: false, message: 'Usuário não autenticado.' });
    }

    const tenantConfig = req.tenantConfig;
    const excelUrl = tenantConfig.excelPreventivasUrl;

    const { buffer } = await downloadExcelViaGraph(accessToken, excelUrl);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    const sampleHeaders = [];
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      if (rows[i] && rows[i].length > 0) {
        sampleHeaders.push({ lineIndex: i, cells: rows[i] });
      }
    }

    let headerRowIdx = 0;
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      const row = rows[i];
      if (!row || row.length <= 1) continue;
      const cells = row.map((h) => String(h || '').trim().toLowerCase());
      if (cells.some((h) => h.includes('pavimento') || h.includes('piso')) && cells.some((h) => h.includes('descrição') || h.includes('descricao') || h.includes('localizacao'))) {
        headerRowIdx = i;
        break;
      }
    }

    const header = (rows[headerRowIdx] || []).map((h) => String(h || '').trim());
    const headerLower = header.map((h) => h.toLowerCase());

    const anoInspect = parseInt(req.query.ano, 10) || new Date().getFullYear();
    const colMes = headerLower.findIndex((h) => (h.includes('mês') || h.includes('mes')) && !h.includes('realizado'));
    const colRealizado = findRealizadoColumnIndex(headerLower, anoInspect);

    let totalJulho = 0;
    let julhoSim = 0;
    let julhoNao = 0;
    let julhoVazio = 0;
    const analiseLinhas = [];

    for (let i = headerRowIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.length === 0) continue;
      const valMes = String(r[colMes] != null ? r[colMes] : '').trim();
      const valRealizado = String(r[colRealizado] != null ? r[colRealizado] : '').trim();

      const mesClean = valMes.toLowerCase();
      if (mesClean === 'julho' || mesClean === 'jul' || mesClean === '7') {
        totalJulho++;
        const realClean = valRealizado.toLowerCase();
        if (realClean === 'sim' || realClean === 's') julhoSim++;
        else if (realClean === 'não' || realClean === 'nao' || realClean === 'n') julhoNao++;
        else if (realClean === '') julhoVazio++;

        if (analiseLinhas.length < 20) {
          analiseLinhas.push({
            excelRowIndex: i + 1,
            mesValor: valMes,
            realizadoValor: valRealizado,
            linhaCompleta: r,
          });
        }
      }
    }

    res.json({
      success: true,
      data: {
        sheetName,
        totalLinhasPlanilha: rows.length,
        headerRowIdx,
        header,
        colunasIdentificadas: {
          colMes: { index: colMes, nome: header[colMes] },
          colRealizado: { index: colRealizado, nome: header[colRealizado] },
        },
        resumoJulho: {
          totalJulho,
          julhoSim,
          julhoNao,
          julhoVazio,
          outros: totalJulho - (julhoSim + julhoNao + julhoVazio),
        },
        amostraJulho: analiseLinhas,
        sampleHeaders,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const debugLists = async (req, res, next) => {
  try {
    const accessToken = req.session?.accessToken;
    if (!accessToken) {
      return res.status(401).json({ success: false, message: 'Usuário não autenticado.' });
    }
    const graphClient = getGraphClient(accessToken);
    const { siteId } = await resolveSharePointIds(graphClient, 'TESTE_PREVENTIVAS_APP');
    const resList = await graphClient.api(`/sites/${siteId}/lists`).get();
    res.json(resList.value.map(l => ({ displayName: l.displayName, webUrl: l.webUrl, name: l.name })));
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const goToList = async (req, res, next) => {
  try {
    const accessToken = req.session?.accessToken;
    if (!accessToken) {
      return res.status(401).send('Usuário não autenticado no TorresCx. Por favor, realize o login novamente.');
    }
    const tenantConfig = req.tenantConfig;
    const listKey = req.query.list; // e.g. 'listaCorretivas', 'listaHistoricoPreventivas', 'listaHistoricoPreventivasBms', 'listaHistoricoPreventivasSca'
    const sistema = (req.query.sistema || '').toLowerCase();
    const isBMS = sistema === 'bms';
    const isSCA = sistema === 'sca';
    const isCFTV = sistema === 'cftv';
    const isHibrido = sistema === 'bms-sca-cftv';

    let listName = tenantConfig[listKey];
    if (isHibrido) {
      if (listKey === 'listaHistoricoPreventivas' || listKey === 'listaHistoricoPreventivasBmsScaCftv') {
        listName = tenantConfig.listaHistoricoPreventivasBmsScaCftv || tenantConfig.listaHistoricoPreventivas;
      } else if (listKey === 'listaCorretivas' || listKey === 'listaCorretivasBmsScaCftv') {
        listName = tenantConfig.listaCorretivasBmsScaCftv || tenantConfig.listaCorretivas;
      }
    } else if (isCFTV) {
      if (listKey === 'listaHistoricoPreventivas' || listKey === 'listaHistoricoPreventivasCftv') {
        listName = tenantConfig.listaHistoricoPreventivasCftv || tenantConfig.listaHistoricoPreventivas;
      } else if (listKey === 'listaCorretivas' || listKey === 'listaCorretivasCftv') {
        listName = tenantConfig.listaCorretivasCftv || tenantConfig.listaCorretivas;
      }
    } else if (isSCA) {
      if (listKey === 'listaHistoricoPreventivas' || listKey === 'listaHistoricoPreventivasSca') {
        listName = tenantConfig.listaHistoricoPreventivasSca || tenantConfig.listaHistoricoPreventivas;
      } else if (listKey === 'listaCorretivas' || listKey === 'listaCorretivasSca') {
        listName = tenantConfig.listaCorretivasSca || tenantConfig.listaCorretivas;
      }
    } else if (isBMS) {
      if (listKey === 'listaHistoricoPreventivas' || listKey === 'listaHistoricoPreventivasBms') {
        listName = tenantConfig.listaHistoricoPreventivasBms || tenantConfig.listaHistoricoPreventivas;
      } else if (listKey === 'listaCorretivas' || listKey === 'listaCorretivasBms') {
        listName = tenantConfig.listaCorretivasBms || tenantConfig.listaCorretivas;
      }
    } else {
      if (!listName && (listKey === 'listaHistoricoPreventivasBms' || listKey === 'listaHistoricoPreventivasSca' || listKey === 'listaHistoricoPreventivasCftv' || listKey === 'listaHistoricoPreventivasBmsScaCftv')) {
        listName = tenantConfig.listaHistoricoPreventivas;
      }
    }

    if (!listName) {
      return res.status(400).send(`Lista "${listKey}" não configurada para este cliente.`);
    }

    const graphClient = getGraphClient(accessToken);
    let resolved;
    try {
      resolved = await resolveSharePointIds(graphClient, listName);
    } catch (err) {
      // Se for BMS e a lista tiver ou não _BMS_, tenta a variante alternativa
      const altName = listName.includes('_BMS_')
        ? listName.replace('_BMS_', '_')
        : (tenantConfig.listaHistoricoPreventivas || listName);

      if (altName && altName !== listName) {
        console.warn(`⚠️ [goToList] Tentando lista alternativa "${altName}" após erro em "${listName}"`);
        resolved = await resolveSharePointIds(graphClient, altName);
      } else {
        throw err;
      }
    }

    const { siteId, listId } = resolved;
    const listMeta = await graphClient.api(`/sites/${siteId}/lists/${listId}`).select('webUrl').get();
    
    if (listMeta && listMeta.webUrl) {
      return res.redirect(listMeta.webUrl);
    } else {
      return res.status(500).send('Não foi possível obter a URL da lista do SharePoint.');
    }
  } catch (err) {
    return res.status(500).send(`Erro ao obter link da lista: ${err.message}`);
  }
};

/**
 * Converte índice de coluna (0-indexed) em letra de coluna do Excel.
 * 0 = A, 1 = B, ..., 25 = Z, 26 = AA, etc.
 */
function getColumnLetter(index) {
  let letter = '';
  let num = index;
  while (num >= 0) {
    letter = String.fromCharCode((num % 26) + 65) + letter;
    num = Math.floor(num / 26) - 1;
  }
  return letter;
}

module.exports = { getDispositivos, salvar, debugColumns, getDashboardStatus, inspectExcel, debugLists, goToList };
