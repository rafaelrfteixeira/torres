/**
 * matrizMestraService.js — Leitura e Parse da Matriz Mestra (Excel) de Preventivas
 */

const XLSX = require('xlsx');

const MESES_MAP = {
  'janeiro': 1, 'fevereiro': 2, 'março': 3, 'marco': 3,
  'abril': 4, 'maio': 5, 'junho': 6,
  'julho': 7, 'agosto': 8, 'setembro': 9,
  'outubro': 10, 'novembro': 11, 'dezembro': 12,
  'jan': 1, 'fev': 2, 'mar': 3, 'abr': 4, 'mai': 5, 'jun': 6,
  'jul': 7, 'ago': 8, 'set': 9, 'out': 10, 'nov': 11, 'dez': 12,
};

/**
 * Converte URL de compartilhamento em Sharing Token (Base64 URL-safe + prefixo u!)
 */
function encodeSharingUrl(url) {
  const cleanUrl = url.split('?')[0];
  const base64 = Buffer.from(cleanUrl, 'utf-8').toString('base64');
  const base64UrlSafe = base64
    .replace(/=+$/, '')
    .replace(/\//g, '_')
    .replace(/\+/g, '-');
  return `u!${base64UrlSafe}`;
}

/**
 * Faz download de um arquivo via Graph API e retorna o buffer.
 */
async function downloadExcelViaGraph(accessToken, sharingUrl) {
  const sharingToken = encodeSharingUrl(sharingUrl);
  const baseUrl = 'https://graph.microsoft.com/v1.0';

  console.log('📡 [MatrizMestra] Resolvendo driveItem via shares...');
  const driveItemRes = await fetch(`${baseUrl}/shares/${sharingToken}/driveItem`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'Prefer': 'redeemSharingLink',
    },
  });

  if (!driveItemRes.ok) {
    const err = await driveItemRes.text();
    throw new Error(`Falha ao resolver driveItem: [${driveItemRes.status}] ${err}`);
  }

  const driveItem = await driveItemRes.json();
  const driveId = driveItem.parentReference?.driveId;
  const itemId = driveItem.id;

  if (!driveId || !itemId) {
    throw new Error('driveId ou itemId não encontrados na Matriz Mestra');
  }

  console.log(`📁 [MatrizMestra] Arquivo: ${driveItem.name} (driveId=${driveId}, itemId=${itemId})`);

  const downloadRes = await fetch(`${baseUrl}/drives/${driveId}/items/${itemId}/content`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!downloadRes.ok) {
    const err = await downloadRes.text();
    throw new Error(`Falha no download da Matriz Mestra: [${downloadRes.status}] ${err}`);
  }

  const arrayBuffer = await downloadRes.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    driveId,
    itemId,
    fileName: driveItem.name,
  };
}

function parseMesNumero(mesTexto) {
  if (!mesTexto) return 0;
  const clean = String(mesTexto).trim().toLowerCase();
  if (MESES_MAP[clean]) return MESES_MAP[clean];

  for (const [key, val] of Object.entries(MESES_MAP)) {
    if (clean.includes(key)) return val;
  }

  const num = parseInt(clean, 10);
  if (!isNaN(num) && num >= 1 && num <= 12) return num;
  return 0;
}

/**
 * Localiza a coluna de check "Realizado <ano>" no cabeçalho da Matriz Mestra.
 * Evita fazer fallback para outro ano explícito (ex.: não usar 2026 quando pedir 2027).
 */
function findRealizadoColumnIndex(header, anoAlvo) {
  const anoStr = String(anoAlvo);

  let idx = header.findIndex(
    (h) => h === `realizado ${anoStr}` || h === `realizado_${anoStr}` || h === `realizado-${anoStr}` || h === anoStr
  );
  if (idx !== -1) return idx;

  idx = header.findIndex((h) => h.includes('realizado') && h.includes(anoStr));
  if (idx !== -1) return idx;

  idx = header.findIndex(
    (h) => (h.includes('status') || h.includes('check') || h.includes('executado')) && h.includes(anoStr)
  );
  if (idx !== -1) return idx;

  // Fallback apenas para planilhas sem ano explícito em nenhuma coluna de status/realizado
  const hasAnyExplicitYear = header.some(
    (h) => (h.includes('realizado') || h.includes('status') || h.includes('check') || h.includes('executado')) && /\b20\d{2}\b/.test(h)
  );
  if (!hasAnyExplicitYear) {
    idx = header.findIndex((h) => h.includes('realizado'));
    if (idx !== -1) return idx;
    idx = header.findIndex((h) => h.includes('status') || h.includes('executado'));
    if (idx !== -1) return idx;
  }

  return -1;
}

/**
 * Calcula o status do dispositivo considerando ano e mês programados vs data atual.
 */
function calcularStatusDispositivo(realizado, mesNumero, anoAlvo, now = new Date()) {
  if (realizado) return 'realizado';
  if (!mesNumero || mesNumero <= 0) return 'sem_programacao';

  const anoReal = now.getFullYear();
  const mesReal = now.getMonth() + 1;
  const anoRef = Number(anoAlvo) || anoReal;

  if (anoRef < anoReal) {
    return 'atrasado';
  }
  if (anoRef > anoReal) {
    return 'futuro';
  }
  if (mesNumero < mesReal) return 'atrasado';
  if (mesNumero === mesReal) return 'pendente';
  if (mesNumero > mesReal) return 'futuro';
  return 'sem_programacao';
}

/**
 * Identifica linhas de cabeçalho repetidas dentro da planilha (ex.: seções separadas por sistema).
 */
function isRepeatedHeaderRow({ pavimento, rawTag, tipo, rawDescricao, mesTexto, realizadoRaw, mesNumero }) {
  if (mesNumero > 0) return false;

  const pav = (pavimento || '').toLowerCase();
  const tag = (rawTag || '').toLowerCase();
  const tp = (tipo || '').toLowerCase();
  const desc = (rawDescricao || '').toLowerCase();
  const mes = (mesTexto || '').toLowerCase();
  const real = (realizadoRaw || '').toLowerCase();

  const headerSignals = [
    ['pavimento', 'piso', 'nível', 'nivel', 'setor', 'local'].includes(pav),
    ['tag', 'id', 'código', 'codigo', 'identificação', 'identificacao', 'nvr', 'ativo'].includes(tag),
    ['tipo', 'tipo de equipamento', 'tipo do equipamento', 'tipo equipamento', 'tipo dispositivo', 'categoria', 'sistema'].includes(tp),
    ['descrição', 'descricao', 'localização', 'localizacao', 'ponto', 'dispositivo', 'equipamento'].includes(desc),
    mes.includes('mês') || mes.includes('mes') || mes.includes('manutenção') || mes.includes('manutencao') || mes.includes('programação') || mes.includes('programacao'),
    real.includes('realizado') || real === 'status' || real === 'check',
  ].filter(Boolean).length;

  return headerSignals >= 2;
}

/**
 * Parseia o buffer Excel da Matriz Mestra para o ano informado.
 * Colunas esperadas: Pavimento, Laço, Tipo, Descrição, Mês Manutenção, Realizado 2026 / Realizado 2027
 */
function parseMatrizMestra(buffer, ano = new Date().getFullYear()) {
  const anoAlvo = Number(ano) || new Date().getFullYear();
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error('Nenhuma aba encontrada na Matriz Mestra');

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

  console.log(`📊 [MatrizMestra] ${rows.length} linhas lidas da aba "${sheetName}" (ano alvo: ${anoAlvo})`);
  if (rows.length <= 1) return { dispositivos: [], headerRowIdx: 0, colMap: {}, ano: anoAlvo, realizadoColMissing: false };

  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const row = rows[i];
    if (!row || row.length <= 1) continue;
    const cells = row.map((h) => String(h || '').trim().toLowerCase());
    const hasPavimento = cells.some((h) => h.includes('pavimento') || h.includes('piso') || h.includes('setor') || h.includes('local'));
    const hasDescricao = cells.some((h) => h.includes('descrição') || h.includes('descricao') || h.includes('localizacao') || h.includes('localização') || h.includes('dispositivo') || h.includes('equipamento') || h.includes('ponto') || h.includes('tag'));
    const hasMes = cells.some((h) => h.includes('mês') || h.includes('mes') || h.includes('manutenção') || h.includes('manutencao') || h.includes('programacao') || h.includes('programação') || h.includes('planejado'));
    const hasRealizado = cells.some((h) => h.includes('realizado') || h.includes('status'));
    if ([hasPavimento, hasDescricao, hasMes, hasRealizado].filter(Boolean).length >= 2) {
      headerRowIdx = i;
      break;
    }
  }

  const header = rows[headerRowIdx].map((h) => String(h || '').trim().toLowerCase());
  console.log(`📋 [MatrizMestra] Cabeçalho (linha ${headerRowIdx}):`, JSON.stringify(rows[headerRowIdx]));

  // 1. Procurar especificamente pela coluna "Realizado <anoAlvo>"
  const realizadoIdx = findRealizadoColumnIndex(header, anoAlvo);
  const realizadoColMissing = realizadoIdx === -1;
  if (realizadoColMissing) {
    console.warn(`⚠️ [MatrizMestra] Coluna "Realizado ${anoAlvo}" não encontrada no cabeçalho! Os itens serão tratados como pendentes e não será feita gravação em outro ano.`);
  }

  // 2. Procurar especificamente pela coluna "Mês Manutenção" ou "Mês"
  let mesIdx = header.findIndex((h) => h === 'mês manutenção' || h === 'mes manutencao' || h === 'mês' || h === 'mes');
  if (mesIdx === -1) {
    mesIdx = header.findIndex((h) => (h.includes('mês') || h.includes('mes')) && !h.includes('realizado'));
  }
  if (mesIdx === -1) {
    mesIdx = header.findIndex((h) => (h.includes('manutenção') || h.includes('manutencao') || h.includes('programação') || h.includes('programacao') || h.includes('planejado')) && !h.includes('realizado'));
  }

  // 3. TAG / Identificação
  let tagIdx = header.findIndex((h) => h === 'tag' || h.startsWith('tag ') || h === 'id' || h === 'código' || h === 'codigo' || h === 'identificação' || h === 'identificacao' || h === 'ativo');
  if (tagIdx === -1) {
    tagIdx = header.findIndex((h) => (h.includes('tag') || h.includes('identifica') || h.includes('código') || h.includes('codigo') || h.includes('ativo')) && !h.includes('montagem'));
  }
  if (tagIdx === -1) {
    tagIdx = header.findIndex((h) => h === 'item' || h === 'nº' || h === 'no.' || h === 'número' || h === 'numero');
  }

  // 4. Tipo de equipamento (ou sistema em planilhas híbridas)
  let tipoIdx = header.findIndex((h) => h === 'tipo' || h.includes('tipo de equipamento') || h.includes('tipo do equipamento') || h.includes('tipo equipamento') || h.includes('tipo dispositivo') || h.includes('categoria'));
  if (tipoIdx === -1) {
    tipoIdx = header.findIndex((h) => h.includes('tipo') && !h.includes('dispositivo'));
  }
  if (tipoIdx === -1) {
    tipoIdx = header.findIndex((h) => h.includes('tipo') || h.includes('equipamento'));
  }

  // 5. Pavimento / Local
  let pavIdx = header.findIndex((h) => h.includes('pavimento') || h.includes('piso') || h.includes('nível') || h.includes('nivel'));
  if (pavIdx === -1) {
    pavIdx = header.findIndex((h) => h.includes('setor') || h.includes('local') || h.includes('área') || h.includes('area'));
  }

  // 6. Laço / Painel / Circuito
  let lacoIdx = header.findIndex((h) => h.includes('laço') || h.includes('laco') || h.includes('circuito') || h.includes('painel') || h.includes('quadro'));

  // 7. Descrição / Localização
  let descIdx = header.findIndex((h) => h === 'descrição' || h === 'descricao' || h === 'localização' || h === 'localizacao' || h === 'ponto' || h === 'dispositivo');
  if (descIdx === -1) {
    descIdx = header.findIndex((h) => (h.includes('descrição') || h.includes('descricao') || h.includes('localização') || h.includes('localizacao') || h.includes('ponto')) && h !== header[tipoIdx]);
  }
  if (descIdx === -1) {
    descIdx = header.findIndex((h) => h.includes('dispositivo') || h.includes('nome'));
  }

  const colMap = {
    pavimento: pavIdx,
    laco: lacoIdx,
    tag: tagIdx,
    tipo: tipoIdx,
    descricao: descIdx,
    mesMantencao: mesIdx !== -1 ? mesIdx : 4,
    realizado: realizadoIdx,
  };

  if (colMap.pavimento === -1) colMap.pavimento = 0;
  if (colMap.descricao === -1) colMap.descricao = tagIdx !== -1 ? tagIdx : (tipoIdx !== -1 ? tipoIdx : 3);

  console.log(`🔍 [MatrizMestra] Índices de colunas mapeados (ano ${anoAlvo}):`, colMap);

  const now = new Date();

  const dispositivos = rows.slice(headerRowIdx + 1)
    .filter((row) => row && row.length > 0)
    .map((row, index) => {
      const pavimento = colMap.pavimento !== -1 && row[colMap.pavimento] != null ? String(row[colMap.pavimento]).trim() : '';
      const laco = colMap.laco !== -1 && row[colMap.laco] != null ? String(row[colMap.laco]).trim() : '';
      const rawTag = colMap.tag !== -1 && row[colMap.tag] != null ? String(row[colMap.tag]).trim() : '';
      const tipo = colMap.tipo !== -1 && row[colMap.tipo] != null ? String(row[colMap.tipo]).trim() : '';
      const rawDescricao = colMap.descricao !== -1 && row[colMap.descricao] != null ? String(row[colMap.descricao]).trim() : '';
      const mesTexto = row[colMap.mesMantencao] != null ? String(row[colMap.mesMantencao]).trim().toLowerCase() : '';
      const realizadoRaw = colMap.realizado !== -1 && row[colMap.realizado] != null
        ? String(row[colMap.realizado]).trim().toLowerCase()
        : '';

      const descricao = rawDescricao || rawTag || tipo || (pavimento ? `${pavimento} ${laco}` : 'Dispositivo');
      const tag = rawTag || (laco ? (pavimento ? `${pavimento} ${laco}` : laco) : (rawDescricao || 'TAG-N/A'));

      const mesNumero = parseMesNumero(mesTexto);
      if (isRepeatedHeaderRow({ pavimento, rawTag, tipo, rawDescricao, mesTexto, realizadoRaw, mesNumero })) {
        return null;
      }

      const realizado = realizadoRaw === 'sim' || realizadoRaw === 's' || realizadoRaw === 'yes' || realizadoRaw === 'ok';
      const status = calcularStatusDispositivo(realizado, mesNumero, anoAlvo, now);

      if (index < 5) {
        console.log(`  [Row ${index + 1}] Pavimento: "${pavimento}", TAG: "${tag}", Tipo: "${tipo}", Descrição: "${descricao}", Mês: "${mesTexto}" (${mesNumero}), RealizadoRaw: "${realizadoRaw}" -> Realizado: ${realizado}`);
      }

      return {
        rowIndex: headerRowIdx + 1 + index,
        realizadoColIndex: colMap.realizado,
        pavimento,
        laco,
        tag,
        rawTag,
        tipo,
        descricao,
        mesMantencao: mesTexto,
        mesNumero,
        realizadoRaw,
        realizado,
        status,
      };
    })
    .filter((d) => d && (d.descricao !== '' || d.tag !== 'TAG-N/A'));

  const mesResumo = {};
  dispositivos.forEach((d) => {
    const k = d.mesMantencao || 'sem_mes';
    if (!mesResumo[k]) mesResumo[k] = { mesNumero: d.mesNumero, total: 0, sim: 0, nao: 0, rawValues: {} };
    mesResumo[k].total++;
    const raw = String(d.realizadoRaw || '').toLowerCase();
    mesResumo[k].rawValues[raw] = (mesResumo[k].rawValues[raw] || 0) + 1;
    if (d.realizado) mesResumo[k].sim++;
    else mesResumo[k].nao++;
  });

  console.log('\n======================================================');
  console.log('📊 [MatrizMestra] RESUMO DA PLANILHA EXCEL POR MÊS:');
  console.log(JSON.stringify(mesResumo, null, 2));
  console.log('======================================================\n');
  console.log('======================================================\n');

  console.log(`✅ [MatrizMestra] ${dispositivos.length} dispositivos parseados (ano ${anoAlvo}). Sim count total: ${dispositivos.filter((d) => d.realizado).length}`);
  return { dispositivos, headerRowIdx, colMap, ano: anoAlvo, realizadoColMissing };
}

module.exports = {
  MESES_MAP,
  encodeSharingUrl,
  downloadExcelViaGraph,
  findRealizadoColumnIndex,
  calcularStatusDispositivo,
  parseMatrizMestra,
};
