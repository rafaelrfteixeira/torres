import { useState, useEffect, useRef } from 'react';
import {
  X, Camera, Clock, AlertTriangle, CheckCircle2, ShieldAlert,
  Wrench, ChevronDown, Loader2, Save, Lock, Unlock,
  Image as ImageIcon, Upload, Trash2, Eye, RefreshCw, FolderOpen
} from 'lucide-react';
import { syncManager } from '../services/syncManager';

/**
 * InspecaoFormModal — Modal de Inspeção de Preventiva
 *
 * Formulário baseado no modelo operacional (form_preventiva 1.html).
 * Renderiza o checklist dinâmico de acordo com o tipo de dispositivo,
 * com upload de imagens (base64) e cálculo automático de horas.
 *
 * @param {Object}   props.dispositivo     - Dados do dispositivo selecionado
 * @param {Object}   props.user            - Dados do usuário logado
 * @param {Object}   props.currentShopping - Metadata do shopping atual
 * @param {string}   props.tenant          - ID do tenant
 * @param {function} props.onClose         - Callback para fechar o modal
 * @param {function} props.onSaved         - Callback pós-salvamento bem-sucedido
 */

// ============================================
// Banco de Atividades por Tipo de Dispositivo
// ============================================
const CHECKLISTS = {
  // SDAI (Sistema de Detecção e Alarme de Incêndio)
  'Detector de Fumaça': [
    'Inspeção visual',
    'Verificação de LEDs de funcionamento do detector',
    'Retirada do detector da base gerando trouble no painel',
    'Conferência de label do painel de Incêndio',
    'Limpeza do equipamento',
    'Verificação de cabos e conexões na base',
    'Reaperto de parafusos',
    'Teste de acionamento com spray ou soprador térmico',
  ],
  'Acionador Manual': [
    'Inspeção visual',
    'Limpeza do equipamento',
    'Verificação de cabos e conexões',
    'Reaperto de parafusos',
    'Teste de acionamento',
    'Conferência de label do painel de Incêndio',
    'Verificação de LEDs de funcionamento do acionador',
  ],
  'Módulo de Monitoramento': [
    'Inspeção visual',
    'Verificação de LEDs de funcionamento do módulo',
    'Validação de resistor de fim de linha',
    'Limpeza do equipamento',
    'Verificação de cabos e conexões',
    'Reaperto de parafusos',
    'Teste de acionamento do dispositivo',
    'Conferência de label do painel de Incêndio',
  ],
  'Acionamento': [
    'Verificar se todas as sirenes apresentam o correto funcionamento',
  ],
  // BMS (Building Management System)
  'Medidor MEI-PRO (Automação)': [
    'Inspeção visual e integridade física do medidor MEI-PRO',
    'Verificação dos LEDs de status e operação (RUN / Status / Alarme)',
    'Verificação dos LEDs de tráfego de comunicação (TX / RX / Link)',
    'Verificação de encaixe firme dos conectores dos TCs e régua de alimentação',
    'Verificação física do cabo de comunicação (RS-485 / Ethernet) e conexões',
    'Confirmação de status "Online" e envio de dados para o supervisório',
    'Validação de coerência das leituras de tensão no display / supervisório',
    'Validação de potência ativa positiva nas lojas ativas (sem inversão de TC)',
    'Validação de coerência entre o consumo medido e a atividade real da loja',
    'Verificação das portas I/O',
  ],
  'Painel de Automação de Iluminação': [
    'Inspeção visual geral e limpeza interna do painel e canaletas',
    'Medição da tensão de saída da(s) fonte(s) DC (ex.: 24Vcc estável)',
    'Verificação dos LEDs de status e diagnóstico dos controladores (PWR / RUN / ERR)',
    'Verificação dos LEDs de tráfego de rede e comunicação (TX / RX / Link)',
    'Confirmação de status "Online" dos controladores no sistema supervisório',
    'Verificação do estado físico, encaixe e fixação dos relés auxiliares nas bases',
    'Inspeção e reaperto das conexões em bornes e réguas de comando',
    'Verificação da posição das chaves seletoras (Manual / Automático / Remoto)',
    'Teste funcional de comando (Ligar / Desligar setores) via supervisório',
    'Validação da resposta de status/feedback da iluminação no supervisório',
  ],
  'Painel de Automação de Ar Condicionado (HVAC / Fancoils)': [
    'Inspeção visual geral, conservação e limpeza interna do painel e canaletas',
    'Medição e validação da tensão de alimentação auxiliar (24Vca / 24Vcc estável)',
    'Verificação dos LEDs de diagnóstico dos controladores DDC (PWR / RUN / ERR)',
    'Verificação dos LEDs de tráfego de rede (BACnet / Modbus / Ethernet)',
    'Confirmação de status "Online" dos controladores no supervisório (BMS)',
    'Validação de coerência das leituras de sensores (temperatura de insuflamento/retorno)',
    'Teste funcional do comando de acionamento do ventilador do fancoil e retorno de status',
    'Teste de abertura e fechamento dos atuadores das válvulas de água gelada (0-10V)',
    'Verificação do status dos alarmes digitais (pressostato de filtro sujo / fluxo de ar)',
    'Inspeção e reaperto das conexões em bornes e réguas de comando e sensores',
  ],
  // BMS RioMar Recife e RioMar Aracaju (Controladores e Painéis)
  'Painel de Automação / Controlador BMS': [
    'Inspeção visual dos equipamentos',
    'Limpeza interna e externa dos equipamentos',
    'Verificação da tensão de alimentação do painel 220Vac',
    'Verificação da tensão de alimentação do controlador 24Vac',
    'Inspeção dos fusíveis',
    'Reaperto de terminais',
    'Inspeção visual da comunicação do controlador',
    'Verificação dos dispositivos Dry Contact',
    'Verificação dos dispositivos Thermistor',
    'Verificação dos dispositivos 0 – 10V',
    'Verificação dos dispositivos 4 – 20mA',
  ],
  'Painel de Automação / Controlador BMS (RioMar Recife)': [
    'Inspeção visual dos equipamentos',
    'Limpeza interna e externa dos equipamentos',
    'Verificação da tensão de alimentação do painel 220Vac',
    'Verificação da tensão de alimentação do controlador 24Vac',
    'Inspeção dos fusíveis',
    'Reaperto de terminais',
    'Inspeção visual da comunicação do controlador',
    'Verificação dos dispositivos Dry Contact',
    'Verificação dos dispositivos Thermistor',
    'Verificação dos dispositivos 0 – 10V',
    'Verificação dos dispositivos 4 – 20mA',
  ],
  // SCA (Sistema de Controle de Acesso)
  'Dispositivo de Controle de Acesso (SCA)': [
    'Inspeção visual dos equipamentos',
    'Inspeção visual da fixação dos equipamentos',
    'Inspeção do fusível de alimentação 12vcc',
    'Reaperto de terminais',
    'Limpeza interna e externa dos equipamentos',
    'Inspeção da comunicação do Terminal IP',
    'Inspeção da porta de comunicação Switch',
    'Inspeção do eletroímã',
    'Inspeção do botão de requisição de saída',
  ],
  'Dispositivo de Controle de Acesso (SCA) - Ecourbis': [
    'Inspeção física do dispositivo',
    'Reaperto dos periféricos(Eletroímã, leitoras, botões de liberação, e botão de emergência)',
    'Realizar testes de funcionamento da leitora, liberação do eletroímã, liberação de acesso e botão de emergência)',
    'Confirmar presença de etiqueta de identificação',
  ],
  // CFTV (Circuito Fechado de TV)
  'Câmera / Dispositivo CFTV': [
    'Confirmar integridade física do dispositivo',
    'Realizar reaperto das conexões',
    'Realizar limpeza da câmera',
    'Confirmar armazenamento de imagem da câmera',
    'Confirmar presença de etiqueta de identificação',
  ],
};

// Fallback genérico
const CHECKLIST_GENERICO = [
  'Inspeção visual',
  'Verificação de LEDs de funcionamento',
  'Limpeza do equipamento',
  'Verificação de cabos e conexões',
  'Reaperto de parafusos',
  'Teste de acionamento',
  'Conferência de label do painel de Incêndio',
];

const GRAVIDADE_OPCOES = [
  { value: 'Baixa', label: 'Baixa' },
  { value: 'Média', label: 'Média' },
  { value: 'Alta', label: 'Alta' },
  { value: 'Crítica', label: 'Crítica (Risco de Inoperância)' },
];

/**
 * Comprime e redimensiona uma imagem no navegador via HTML5 Canvas
 * @param {File} file - Arquivo de imagem selecionado no input
 * @param {number} maxWidth - Largura/altura máxima em pixels (default: 800)
 * @param {number} quality - Qualidade da compressão JPEG (0 a 1, default: 0.5)
 * @returns {Promise<string>} Base64 da imagem otimizada
 */
function compressImage(file, maxWidth = 800, quality = 0.5) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxWidth) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxWidth) / height);
            height = maxWidth;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedBase64);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

function formatHybridLocalizacao(disp) {
  if (!disp) return '';
  const desc = (disp.descricao || '').trim();
  const pav = (disp.pavimento || '').trim();

  const parts = [];
  const pushUnique = (val) => {
    if (!val) return;
    const lower = val.toLowerCase();
    if (!parts.some((p) => p.toLowerCase() === lower)) {
      parts.push(val);
    }
  };

  pushUnique(desc);
  if (pav && pav !== 'Área Comum') {
    pushUnique(pav);
  }

  return parts.join(' - ');
}

// Resolve o sistema específico de um dispositivo (suporta o módulo híbrido BMS / SCA / CFTV)
function resolveDeviceSystem(tipo, descricao, sistema) {
  const s = String(sistema || 'sdai').toLowerCase();
  if (s !== 'bms-sca-cftv') return s;

  const t = String(tipo || '').toLowerCase();
  const d = String(descricao || '').toLowerCase();
  if (t.includes('cftv') || t.includes('câmera') || t.includes('camera') || (!t && (d.includes('cftv') || d.includes('câmera') || d.includes('camera')))) {
    return 'cftv';
  }
  if (t.includes('sca') || t.includes('controle de acesso') || t.includes('acesso') || t.includes('catraca') || t.includes('leitora') || (!t && (d.includes('sca') || d.includes('acesso') || d.includes('catraca')))) {
    return 'sca';
  }
  return 'bms';
}

// Detecta tipo de checklist com base no campo "Tipo", "Descrição", "Sistema" e "Tenant"
function resolveChecklist(tipo, descricao, sistema, tenant) {
  const effectiveSistema = resolveDeviceSystem(tipo, descricao, sistema);
  const isBMS = effectiveSistema === 'bms';
  const isSCA = effectiveSistema === 'sca';
  const isCFTV = effectiveSistema === 'cftv';
  const t = String(tipo || '').toLowerCase();
  const d = String(descricao || '').toLowerCase();
  const isRioMarRecife = tenant === 'riomar-recife';
  const isRioMarAracaju = tenant === 'riomar-aracaju';
  const isJcpmTradeCenter = tenant === 'jcpm-trade-center';
  const isShoppingGuararapes = tenant === 'shopping-guararapes';
  const isSalvadorNorte = tenant === 'salvador-norte';
  const isEcourbis = tenant === 'ecourbis';
  const isEmpresarialCiceroDias = tenant === 'empresarial-cicero-dias';
  const isMoinhoRecife = tenant === 'moinho-recife';
  const isJanssen = tenant === 'janssen';

  if (isCFTV) {
    return {
      label: tipo || 'Câmera / Dispositivo CFTV',
      items: CHECKLISTS['Câmera / Dispositivo CFTV'],
    };
  }

  if (isSCA) {
    return {
      label: tipo || 'Dispositivo SCA',
      items: isEcourbis
        ? CHECKLISTS['Dispositivo de Controle de Acesso (SCA) - Ecourbis']
        : CHECKLISTS['Dispositivo de Controle de Acesso (SCA)'],
    };
  }

  if (isBMS) {
    if (isJanssen) {
      return {
        label: tipo || 'Painel de Automação de Ar Condicionado (HVAC / Fancoils)',
        items: CHECKLISTS['Painel de Automação de Ar Condicionado (HVAC / Fancoils)'],
      };
    }

    if (isMoinhoRecife) {
      if (
        t.includes('medidor') || t.includes('medição') || t.includes('medicao') || t.includes('mei') ||
        (!t.includes('bms') && (d.includes('medidor') || d.includes('mei-pro') || d.includes('mei pro')))
      ) {
        return {
          label: tipo || 'Medidor',
          items: CHECKLISTS['Medidor MEI-PRO (Automação)'],
        };
      }
      return {
        label: tipo || 'BMS',
        items: CHECKLISTS['Painel de Automação / Controlador BMS'],
      };
    }

    if (isRioMarRecife || isRioMarAracaju || isJcpmTradeCenter || isShoppingGuararapes || isSalvadorNorte || isEcourbis || isEmpresarialCiceroDias) {
      return {
        label: tipo || 'Controlador / Painel BMS',
        items: CHECKLISTS['Painel de Automação / Controlador BMS'],
      };
    }

    if (
      t.includes('medi') || t.includes('medidor') || t.includes('mei') || t.includes('consumo') || t.includes('energia') ||
      t.includes('tc') || d.includes('mei') || d.includes('medidor') || d.includes('tc')
    ) {
      return {
        label: tipo || 'Medição',
        items: CHECKLISTS['Medidor MEI-PRO (Automação)'],
      };
    }

    if (
      t.includes('ar') || t.includes('hvac') || t.includes('fancoil') || t.includes('fan-coil') ||
      t.includes('clima') || t.includes('cag') || t.includes('chiller') || d.includes('fancoil') ||
      d.includes('fan coil') || d.includes('ar condicionado') || d.includes('hvac') ||
      d.includes('climatizacao') || d.includes('climatização')
    ) {
      return {
        label: tipo || 'Fancoil',
        items: CHECKLISTS['Painel de Automação de Ar Condicionado (HVAC / Fancoils)'],
      };
    }

    if (
      t.includes('ilumina') || t.includes('ilum') || t.includes('luz') || d.includes('ilumina') ||
      d.includes('ilum') || d.includes('luz') || d.includes('qtai') || d.includes('qti')
    ) {
      return {
        label: tipo || 'Iluminação',
        items: CHECKLISTS['Painel de Automação de Iluminação'],
      };
    }

    return {
      label: tipo || 'Painel de Automação',
      items: CHECKLISTS['Painel de Automação de Iluminação'],
    };
  }

  // SDAI
  if (t.includes('acionamento')) {
    return { label: tipo || 'Acionamento', items: CHECKLISTS['Acionamento'] };
  }
  if (t.includes('detector') || t.includes('fumaça') || t.includes('fumaca') || t.includes('termico') || t.includes('térmico') || t === 'df' || t === 'dt') {
    return { label: tipo || 'Detector de Fumaça', items: CHECKLISTS['Detector de Fumaça'] };
  }
  if (t.includes('acionador') || t.includes('manual') || t === 'am') {
    return { label: tipo || 'Acionador Manual', items: CHECKLISTS['Acionador Manual'] };
  }
  if (t.includes('módulo') || t.includes('modulo') || t.includes('monitoramento') || t === 'mod') {
    return { label: tipo || 'Módulo de Monitoramento', items: CHECKLISTS['Módulo de Monitoramento'] };
  }
  return { label: tipo || 'Dispositivo', items: CHECKLIST_GENERICO };
}

function getTodayDateString() {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

export default function InspecaoFormModal({ dispositivo, user, currentShopping, tenant, sistema = 'sdai', onClose, onSaved }) {
  const modalRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const isHibrido = String(sistema || '').toLowerCase() === 'bms-sca-cftv';
  const effectiveSistema = resolveDeviceSystem(dispositivo?.tipo, dispositivo?.descricao, sistema);
  const isBMS = effectiveSistema === 'bms';
  const isSCA = effectiveSistema === 'sca';
  const isCFTV = effectiveSistema === 'cftv';

  // Form state
  const [dataExecucao, setDataExecucao] = useState(getTodayDateString());
  const [acessivel, setAcessivel] = useState(null); // null, 'sim', 'nao'
  const [gravidadeFalha, setGravidadeFalha] = useState('Média');
  const [descricaoDefeito, setDescricaoDefeito] = useState('');
  const [observacoesGerais, setObservacoesGerais] = useState('');
  const [horarioInicio, setHorarioInicio] = useState('');
  const [horarioTermino, setHorarioTermino] = useState('');
  const [totalHoras, setTotalHoras] = useState('');
  const [imagem1, setImagem1] = useState(null);
  const [imagem2, setImagem2] = useState(null);
  const [preview1, setPreview1] = useState(null);
  const [preview2, setPreview2] = useState(null);

  // Referências para os inputs de arquivo (Câmera direta vs Galeria)
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const pendingSlotRef = useRef(1); // 1 ou 2

  // Estado para o modal de escolha da origem da foto e zoom
  const [photoSourceModalSlot, setPhotoSourceModalSlot] = useState(null); // null, 1 ou 2
  const [selectedZoomImage, setSelectedZoomImage] = useState(null); // null ou string base64

  // Checklist dinâmico com base no tipo fixo da matriz mestra
  const initialResolved = resolveChecklist(dispositivo?.tipo, dispositivo?.descricao, sistema, tenant);
  const [tipoLabel, setTipoLabel] = useState(initialResolved.label);
  const [checklistRespostas, setChecklistRespostas] = useState(() =>
    initialResolved.items.map((atividade) => ({ atividade, status: '' }))
  );

  // Resetar checklist se o dispositivo mudar
  useEffect(() => {
    const res = resolveChecklist(dispositivo?.tipo, dispositivo?.descricao, sistema, tenant);
    setTipoLabel(res.label);
    setChecklistRespostas(
      res.items.map((atividade) => ({ atividade, status: '' }))
    );
    setDataExecucao(getTodayDateString());
    setAcessivel(null);
    setDescricaoDefeito('');
    setObservacoesGerais('');
    setImagem1(null);
    setImagem2(null);
    setPreview1(null);
    setPreview2(null);
    setPhotoSourceModalSlot(null);
    setSelectedZoomImage(null);
  }, [dispositivo?.rowIndex, dispositivo?.tag, dispositivo?.tipo, dispositivo?.descricao, sistema, tenant]);

  // Fechar com ESC
  useEffect(() => {
    const handleEsc = (e) => { 
      if (e.key === 'Escape') {
        if (selectedZoomImage) {
          setSelectedZoomImage(null);
        } else if (photoSourceModalSlot) {
          setPhotoSourceModalSlot(null);
        } else {
          onClose();
        }
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [onClose, selectedZoomImage, photoSourceModalSlot]);

  // Lógica condicional de OS
  const temFalhaChecklist = checklistRespostas.some((item) => item.status === 'nao');
  const deveAbrirOS = acessivel === 'nao' || (acessivel === 'sim' && temFalhaChecklist);

  // Handler para checklist
  const handleChecklistChange = (index, valor) => {
    setChecklistRespostas((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], status: valor };
      return updated;
    });
  };

  // Funções de abertura de Câmera / Galeria
  const openPhotoSourceModal = (slot) => {
    pendingSlotRef.current = slot;
    setPhotoSourceModalSlot(slot);
  };

  const handleTriggerCamera = () => {
    setPhotoSourceModalSlot(null);
    if (cameraInputRef.current) {
      cameraInputRef.current.value = '';
      cameraInputRef.current.click();
    }
  };

  const handleTriggerGallery = () => {
    setPhotoSourceModalSlot(null);
    if (galleryInputRef.current) {
      galleryInputRef.current.value = '';
      galleryInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const targetSlot = pendingSlotRef.current;
    try {
      const compressedBase64 = await compressImage(file, 800, 0.5);
      if (targetSlot === 1) {
        setImagem1(compressedBase64);
        setPreview1(compressedBase64);
      } else if (targetSlot === 2) {
        setImagem2(compressedBase64);
        setPreview2(compressedBase64);
      }
    } catch (err) {
      console.error('Erro ao comprimir imagem:', err);
      alert('Não foi possível processar a imagem selecionada.');
    }
  };

  const handleRemovePhoto = (slot) => {
    if (slot === 1) {
      setImagem1(null);
      setPreview1(null);
    } else if (slot === 2) {
      setImagem2(null);
      setPreview2(null);
    }
    setPhotoSourceModalSlot(null);
  };

  // Submissão
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validações
    if (acessivel === null) {
      setSubmitStatus({ type: 'error', message: 'Selecione se o dispositivo está acessível ou não.' });
      setTimeout(() => setSubmitStatus(null), 4000);
      return;
    }

    if (acessivel === 'sim') {
      const temPendente = checklistRespostas.some((item) => !item.status);
      if (temPendente) {
        setSubmitStatus({ type: 'error', message: 'Responda todas as atividades do checklist antes de salvar.' });
        setTimeout(() => setSubmitStatus(null), 4000);
        return;
      }
    }

    if (!horarioInicio) {
      setSubmitStatus({ type: 'error', message: 'Preencha o Horário de Início.' });
      setTimeout(() => setSubmitStatus(null), 4000);
      return;
    }

    if (deveAbrirOS && !descricaoDefeito.trim()) {
      setSubmitStatus({
        type: 'error',
        message: acessivel === 'nao'
          ? 'Descreva o motivo de estar Sem Acesso para abertura da OS.'
          : 'Descreva o defeito encontrado para abertura da OS.',
      });
      setTimeout(() => setSubmitStatus(null), 4000);
      return;
    }

    // Calcular horário de término e total de horas
    const agora = new Date();
    const termino = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
    let totalCalc = '';

    const [h1, m1] = horarioInicio.split(':').map(Number);
    const [h2, m2] = termino.split(':').map(Number);
    let diffMinutes = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (diffMinutes < 0) diffMinutes += 24 * 60;
    const diffH = Math.floor(diffMinutes / 60);
    const diffM = diffMinutes % 60;
    totalCalc = `${String(diffH).padStart(2, '0')}h${String(diffM).padStart(2, '0')}m`;

    setHorarioTermino(termino);
    setTotalHoras(totalCalc);

    // Mapear status final para o Lists
    const resolvedStatusInspecao = acessivel === 'nao'
      ? 'Sem Acesso'
      : (temFalhaChecklist ? 'Com Defeito' : 'Funcionando');

    // Extrai o endereço específico do detector (ex: L7D31, L8D267, L3M168) ou TAG BMS / Híbrido
    const resolveTag = (disp) => {
      if (disp?.rawTag) return disp.rawTag;
      if (disp?.tag && disp.tag !== 'TAG-N/A') return disp.tag;
      const desc = (disp?.descricao || '').trim();
      const match = desc.match(/(L\d+[A-Z]+\d+)/i) || desc.match(/([A-Z]\d+[-_]?[A-Z0-9]+)/i);
      if (match) {
        return disp?.pavimento ? `${disp.pavimento} ${match[1].toUpperCase()}` : match[1].toUpperCase();
      }
      if (disp?.pavimento && disp?.laco) {
        return `${disp.pavimento} ${disp.laco}`;
      }
      return desc || 'TAG-N/A';
    };

    const resolvedLocalizacao = isHibrido
      ? formatHybridLocalizacao(dispositivo)
      : (dispositivo?.descricao || '');

    // Payload
    const payload = {
      tenant,
      sistema: isHibrido ? 'bms-sca-cftv' : (isCFTV ? 'cftv' : (isSCA ? 'sca' : (isBMS ? 'bms' : 'sdai'))),
      sistemaDispositivo: effectiveSistema,
      tag: resolveTag(dispositivo),
      localizacao: resolvedLocalizacao,
      descricao: resolvedLocalizacao,
      pavimento: dispositivo?.pavimento || '',
      tipoDispositivo: tipoLabel,
      dataExecucao,
      statusInspecao: resolvedStatusInspecao,
      checklist: acessivel === 'sim'
        ? checklistRespostas
        : [{ atividade: 'Acesso físico ao local e dispositivo', status: 'nao' }],
      gravidadeFalha: deveAbrirOS ? gravidadeFalha : '',
      descricaoDefeito: deveAbrirOS ? descricaoDefeito : '',
      observacoesGerais,
      tecnicoResponsavel: user?.name || '',
      horarioInicio,
      horarioTermino: termino,
      totalHoras: totalCalc,
      imagem1: imagem1 || '',
      imagem2: imagem2 || '',
      // Dados do Excel para atualização
      rowIndex: dispositivo?.rowIndex,
      realizadoColIndex: dispositivo?.realizadoColIndex,
    };

    setIsLoading(true);
    setSubmitStatus(null);
    let result = null;

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
      result = await syncManager.submitWithOfflineSupport({
        url: `${API_URL}/preventivas/salvar`,
        method: 'POST',
        payload,
        description: `Preventiva [${(isHibrido ? effectiveSistema : (sistema || 'sdai')).toUpperCase()}]: ${tipoLabel} ${resolveTag(dispositivo)} (${dispositivo.descricao || ''})`,
        tenant,
        type: 'preventiva',
      });

      if (result.success) {
        if (result.offline) {
          setSubmitStatus({
            type: 'success',
            message: '💾 Modo Offline: Inspeção salva no dispositivo! Será sincronizada assim que a internet voltar.',
          });
        } else {
          setSubmitStatus({
            type: 'success',
            message: result.data?.osVinculada
              ? `Preventiva salva e OS #${result.data.osVinculada} aberta!`
              : 'Preventiva salva com sucesso!',
          });
        }

        setTimeout(() => {
          onSaved?.(dispositivo);
          onClose();
        }, 1800);
      } else if (result.code === 'DUPLICATE_INSPECTION' || result.status === 409) {
        setSubmitStatus({
          type: 'error',
          message: `⚠️ ${result.message || 'Este dispositivo já foi inspecionado nesta competência.'}`,
        });
        setTimeout(() => {
          onSaved?.(dispositivo);
          onClose();
        }, 2800);
      } else {
        setSubmitStatus({
          type: 'error',
          message: result.message || 'Erro ao processar a preventiva.',
        });
      }
    } catch (error) {
      setSubmitStatus({ type: 'error', message: 'Erro inesperado ao salvar preventiva.' });
      console.error('❌ Erro ao salvar preventiva:', error);
    } finally {
      if (!result?.success && result?.code !== 'DUPLICATE_INSPECTION' && result?.status !== 409) {
        setIsLoading(false);
      }
      setTimeout(() => setSubmitStatus(null), 6000);
    }
  };

  if (!dispositivo) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 backdrop-blur-sm p-2 sm:p-4">
      <div
        ref={modalRef}
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden my-4 animate-slide-in"
      >
        {/* ============================================ */}
        {/* CABEÇALHO DO MODAL                          */}
        {/* ============================================ */}
        <div className={`bg-gradient-to-r ${
          isSCA
            ? 'from-emerald-800 via-green-800 to-teal-800'
            : (isBMS || isCFTV)
              ? 'from-slate-900 via-blue-900 to-indigo-900'
              : 'from-red-800 to-red-600'
        } px-4 sm:px-6 py-4 text-white`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 px-2.5 py-1 bg-black/10 rounded-md border border-white/10 text-xs sm:text-sm">
              {currentShopping?.logo && (
                <div className="bg-white rounded p-0.5">
                  <img src={currentShopping.logo} alt={currentShopping.name} className="h-3 sm:h-4 object-contain" />
                </div>
              )}
              <span className={`font-medium ${isSCA ? 'text-emerald-100' : (isBMS || isCFTV ? 'text-blue-100' : 'text-red-50')}`}>
                {currentShopping?.name} <span className={isSCA ? 'text-emerald-300 mx-1' : (isBMS || isCFTV ? 'text-blue-300 mx-1' : 'text-red-200 mx-1')}>&gt;</span> {
                  isCFTV
                    ? 'Preventiva CFTV'
                    : isSCA
                      ? 'Preventiva SCA (Controle de Acesso)'
                      : isBMS
                        ? 'Preventiva BMS (Automação)'
                        : 'Preventiva SDAI'
                }
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Fechar"
            >
              <X size={20} />
            </button>
          </div>

          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <div className="bg-white rounded-lg px-3 py-1 shadow-sm">
                <img src="/logo.png" alt="Torres Cx" className="h-8 sm:h-10 object-contain" />
              </div>
            </div>
            <h2 className="text-base sm:text-lg font-bold tracking-wide uppercase">Relatório Operacional</h2>
            <p className={`${isSCA ? 'text-emerald-200' : (isBMS || isCFTV ? 'text-blue-200' : 'text-red-200')} text-xs sm:text-sm mt-0.5`}>
              Checklist — Manutenção Preventiva ({
                isCFTV
                  ? 'Áreas Comuns CFTV'
                  : isSCA
                    ? 'Áreas Comuns SCA'
                    : isBMS
                      ? 'Áreas Comuns BMS'
                      : 'Áreas Comuns SDAI'
              })
            </p>
          </div>
        </div>

        {/* ============================================ */}
        {/* FORMULÁRIO                                   */}
        {/* ============================================ */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">

          {/* ---- INFORMAÇÕES DO DISPOSITIVO ---- */}
          <section className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 pb-1 border-b border-slate-200">
              Informações do Dispositivo
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Data</label>
                <input
                  type="date"
                  value={dataExecucao}
                  onChange={(e) => setDataExecucao(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Tipo de Dispositivo</label>
                <input
                  type="text"
                  value={dispositivo?.tipo || tipoLabel || ''}
                  readOnly
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-slate-100 text-slate-600 font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">TAG / ID</label>
                <input
                  type="text"
                  value={dispositivo.rawTag || dispositivo.tag || (dispositivo.laco ? `${dispositivo.pavimento} ${dispositivo.laco}` : dispositivo.descricao)}
                  readOnly
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-slate-100 text-slate-600 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Localização / Descrição</label>
                <input
                  type="text"
                  value={isHibrido ? formatHybridLocalizacao(dispositivo) : (dispositivo.descricao || '')}
                  readOnly
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-slate-100 text-slate-600"
                />
              </div>
            </div>
          </section>

          {/* ---- ACESSIBILIDADE DO DISPOSITIVO (Substitui Status da Inspeção) ---- */}
          <section className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 pb-1 border-b border-slate-200">
              Acessibilidade do Dispositivo <span className="text-red-500">*</span>
            </h3>
            <div className="flex flex-wrap gap-3">
              {/* Opção: Tem Acesso */}
              <label
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                  acessivel === 'sim'
                    ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="acessivel"
                  value="sim"
                  checked={acessivel === 'sim'}
                  onChange={() => setAcessivel('sim')}
                  className="sr-only"
                />
                <Unlock size={18} className={acessivel === 'sim' ? 'text-emerald-600' : 'text-slate-400'} />
                <span className={`text-sm font-medium ${acessivel === 'sim' ? 'text-slate-800' : 'text-slate-600'}`}>
                  Tem Acesso
                </span>
              </label>

              {/* Opção: Sem Acesso */}
              <label
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                  acessivel === 'nao'
                    ? 'border-red-500 bg-red-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="acessivel"
                  value="nao"
                  checked={acessivel === 'nao'}
                  onChange={() => setAcessivel('nao')}
                  className="sr-only"
                />
                <Lock size={18} className={acessivel === 'nao' ? 'text-red-600' : 'text-slate-400'} />
                <span className={`text-sm font-medium ${acessivel === 'nao' ? 'text-slate-800' : 'text-slate-600'}`}>
                  Sem Acesso
                </span>
              </label>
            </div>
          </section>

          {/* ---- CHECKLIST DINÂMICO (Somente se Tem Acesso) ---- */}
          {acessivel === 'sim' && (
            <section className="border border-slate-200 rounded-xl overflow-hidden animate-fade-in">
              <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Atividades de Preventiva — {tipoLabel.toUpperCase()}
                </h3>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${isSCA ? 'bg-emerald-100 text-emerald-800' : (isBMS ? 'bg-cyan-100 text-cyan-800' : 'bg-red-100 text-red-800')}`}>
                  {checklistRespostas.filter(r => r.status).length}/{checklistRespostas.length} respondidos
                </span>
              </div>
              {/* Header da tabela */}
              <div className={`grid grid-cols-[1fr_60px_60px] ${isSCA ? 'bg-emerald-800' : (isBMS ? 'bg-cyan-800' : 'bg-red-800')} text-white text-xs font-semibold uppercase tracking-wider`}>
                <div className="px-4 py-2.5">Atividade Executada</div>
                <div className={`py-2.5 text-center border-l ${isSCA ? 'border-emerald-700' : (isBMS ? 'border-cyan-700' : 'border-red-700')}`}>Sim</div>
                <div className={`py-2.5 text-center border-l ${isSCA ? 'border-emerald-700' : (isBMS ? 'border-cyan-700' : 'border-red-700')}`}>Não</div>
              </div>
              {/* Linhas */}
              {checklistRespostas.map((item, index) => (
                <div
                  key={index}
                  className={`grid grid-cols-[1fr_60px_60px] items-center border-t border-slate-200 ${
                    index % 2 === 0 ? 'bg-white' : 'bg-slate-50'
                  } ${item.status === 'nao' ? 'bg-red-50' : ''}`}
                >
                  <div className="px-4 py-3 text-xs sm:text-sm text-slate-700">
                    <span className={`${isSCA ? 'text-emerald-600' : (isBMS ? 'text-cyan-600' : 'text-red-400')} mr-1.5`}>•</span>
                    {item.atividade}
                  </div>
                  <div className="flex justify-center py-3 border-l border-slate-200">
                    <input
                      type="radio"
                      name={`check_${index}`}
                      value="sim"
                      checked={item.status === 'sim'}
                      onChange={() => handleChecklistChange(index, 'sim')}
                      className={`w-[18px] h-[18px] cursor-pointer ${isSCA ? 'accent-emerald-600' : (isBMS ? 'accent-cyan-600' : 'accent-red-600')}`}
                    />
                  </div>
                  <div className="flex justify-center py-3 border-l border-slate-200">
                    <input
                      type="radio"
                      name={`check_${index}`}
                      value="nao"
                      checked={item.status === 'nao'}
                      onChange={() => handleChecklistChange(index, 'nao')}
                      className={`w-[18px] h-[18px] cursor-pointer ${isSCA ? 'accent-emerald-600' : (isBMS ? 'accent-cyan-600' : 'accent-red-600')}`}
                    />
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* ---- OS CORRETIVA AUTOMÁTICA (Condicional) ---- */}
          {deveAbrirOS && (
            <section className="bg-red-50 border-2 border-red-300 rounded-xl p-4 animate-fade-in">
              <h3 className="text-xs font-bold text-red-700 uppercase tracking-wider mb-2 pb-1 border-b border-red-200 flex items-center gap-2">
                <AlertTriangle size={14} className="text-red-600" />
                Abertura Automática de OS Corretiva
              </h3>
              <p className="text-xs text-red-600 font-medium mb-4">
                {acessivel === 'nao'
                  ? 'O dispositivo está inacessível. Esta preventiva gerará uma OS Corretiva para regularizar o acesso.'
                  : 'Uma ou mais atividades falharam. Esta preventiva gerará um chamado de correção vinculado.'}
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-red-700 uppercase mb-1">Gravidade da Falha</label>
                  <div className="relative">
                    <select
                      value={gravidadeFalha}
                      onChange={(e) => setGravidadeFalha(e.target.value)}
                      className="w-full rounded-lg border border-red-300 px-3 py-2 text-sm bg-white text-slate-700 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none appearance-none pr-8"
                    >
                      {GRAVIDADE_OPCOES.map((g) => (
                        <option key={g.value} value={g.value}>{g.label}</option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-red-700 uppercase mb-1">
                    Descrição Detalhada do Defeito <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={descricaoDefeito}
                    onChange={(e) => setDescricaoDefeito(e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-red-300 px-3 py-2 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none resize-y placeholder:text-slate-400"
                    placeholder={
                      acessivel === 'nao'
                        ? 'Ex: Ponto obstruído por forro gesso fechado sem alçapão de acesso.'
                        : 'Ex: Detector falhou no teste de spray e a base apresenta oxidação nos contatos.'
                    }
                    required
                  />
                </div>
              </div>
            </section>
          )}

          {/* ---- EVIDÊNCIAS FOTOGRÁFICAS ---- */}
          <section className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3 pb-1 border-b border-slate-200">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Evidências Fotográficas (Mínimo 2 fotos)
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">Câmera ou Galeria</span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Card Foto 1 */}
              {preview1 ? (
                <div className="relative h-36 rounded-xl overflow-hidden border border-slate-300 shadow-xs bg-slate-900 group">
                  <img src={preview1} alt="Foto 1" className="w-full h-full object-cover" />
                  <div className="absolute top-2 left-2 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow">
                    <CheckCircle2 size={12} className="text-emerald-400" />
                    <span>Foto 01 (Geral)</span>
                  </div>
                  {/* Barra de ações */}
                  <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                    <button
                      type="button"
                      onClick={() => setSelectedZoomImage(preview1)}
                      className="p-2 bg-white/20 hover:bg-white/40 text-white rounded-lg backdrop-blur-sm transition-colors cursor-pointer"
                      title="Visualizar ampliada"
                    >
                      <Eye size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openPhotoSourceModal(1)}
                      className="p-2 bg-blue-600/80 hover:bg-blue-600 text-white rounded-lg backdrop-blur-sm transition-colors cursor-pointer"
                      title="Alterar foto"
                    >
                      <RefreshCw size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(1)}
                      className="p-2 bg-red-600/80 hover:bg-red-600 text-white rounded-lg backdrop-blur-sm transition-colors cursor-pointer"
                      title="Remover foto"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  {/* Botão de toque móvel para facilitar em celulares */}
                  <button
                    type="button"
                    onClick={() => openPhotoSourceModal(1)}
                    className="sm:hidden absolute bottom-2 right-2 px-2.5 py-1 bg-slate-900/80 text-white text-[11px] font-semibold rounded-lg flex items-center gap-1"
                  >
                    <RefreshCw size={12} />
                    <span>Opções</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openPhotoSourceModal(1)}
                  className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl p-4 bg-white transition-all h-36 cursor-pointer text-center group ${
                    isSCA
                      ? 'hover:border-emerald-500 hover:bg-emerald-50/20'
                      : 'hover:border-red-500 hover:bg-red-50/20'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 transition-colors ${
                    isSCA
                      ? 'group-hover:bg-emerald-100 group-hover:text-emerald-600'
                      : 'group-hover:bg-red-100 group-hover:text-red-600'
                  }`}>
                    <Camera size={20} />
                  </div>
                  <div>
                    <span className={`text-xs font-bold text-slate-700 block ${
                      isSCA ? 'group-hover:text-emerald-700' : 'group-hover:text-red-700'
                    }`}>
                      📷 Foto 01 (Geral)
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      Toque para tirar foto ou selecionar da galeria
                    </span>
                  </div>
                </button>
              )}

              {/* Card Foto 2 */}
              {preview2 ? (
                <div className="relative h-36 rounded-xl overflow-hidden border border-slate-300 shadow-xs bg-slate-900 group">
                  <img src={preview2} alt="Foto 2" className="w-full h-full object-cover" />
                  <div className="absolute top-2 left-2 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow">
                    <CheckCircle2 size={12} className="text-emerald-400" />
                    <span>Foto 02 (Teste/Detalhe)</span>
                  </div>
                  {/* Barra de ações */}
                  <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                    <button
                      type="button"
                      onClick={() => setSelectedZoomImage(preview2)}
                      className="p-2 bg-white/20 hover:bg-white/40 text-white rounded-lg backdrop-blur-sm transition-colors cursor-pointer"
                      title="Visualizar ampliada"
                    >
                      <Eye size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openPhotoSourceModal(2)}
                      className="p-2 bg-blue-600/80 hover:bg-blue-600 text-white rounded-lg backdrop-blur-sm transition-colors cursor-pointer"
                      title="Alterar foto"
                    >
                      <RefreshCw size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(2)}
                      className="p-2 bg-red-600/80 hover:bg-red-600 text-white rounded-lg backdrop-blur-sm transition-colors cursor-pointer"
                      title="Remover foto"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  {/* Botão de toque móvel para facilitar em celulares */}
                  <button
                    type="button"
                    onClick={() => openPhotoSourceModal(2)}
                    className="sm:hidden absolute bottom-2 right-2 px-2.5 py-1 bg-slate-900/80 text-white text-[11px] font-semibold rounded-lg flex items-center gap-1"
                  >
                    <RefreshCw size={12} />
                    <span>Opções</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openPhotoSourceModal(2)}
                  className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl p-4 bg-white transition-all h-36 cursor-pointer text-center group ${
                    isSCA
                      ? 'hover:border-emerald-500 hover:bg-emerald-50/20'
                      : 'hover:border-red-500 hover:bg-red-50/20'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 transition-colors ${
                    isSCA
                      ? 'group-hover:bg-emerald-100 group-hover:text-emerald-600'
                      : 'group-hover:bg-red-100 group-hover:text-red-600'
                  }`}>
                    <Camera size={20} />
                  </div>
                  <div>
                    <span className={`text-xs font-bold text-slate-700 block ${
                      isSCA ? 'group-hover:text-emerald-700' : 'group-hover:text-red-700'
                    }`}>
                      📷 Foto 02 (Teste/Detalhe)
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      Toque para tirar foto ou selecionar da galeria
                    </span>
                  </div>
                </button>
              )}
            </div>
          </section>

          {/* ---- OBSERVAÇÕES GERAIS ---- */}
          <section className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 pb-1 border-b border-slate-200">
              Observações Gerais
            </h3>
            <textarea
              value={observacoesGerais}
              onChange={(e) => setObservacoesGerais(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none resize-y placeholder:text-slate-400"
              placeholder="Notas adicionais sobre o estado geral do ponto..."
            />
          </section>

          {/* ---- REGISTRO DE EXECUÇÃO ---- */}
          <section className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 pb-1 border-b border-slate-200">
              Registro de Execução
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Eng. / Técnico Responsável</label>
                <input
                  type="text"
                  value={user?.name || ''}
                  readOnly
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-slate-100 text-slate-600"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                    Horário Início <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={horarioInicio}
                    onChange={(e) => setHorarioInicio(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Horário Término</label>
                  <input
                    type="time"
                    value={horarioTermino}
                    readOnly
                    placeholder="Automático"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-slate-100 text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Total Horas</label>
                  <input
                    type="text"
                    value={totalHoras}
                    readOnly
                    placeholder="Auto"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-slate-100 text-slate-500"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* ---- NOTA LEGAL ---- */}
          <p className="text-[10px] text-slate-400 leading-relaxed px-1">
            {isCFTV
              ? '* A manutenção preventiva de Circuito Fechado de TV (CFTV) visa assegurar a integridade física, limpeza, conectividade e armazenamento de imagens das câmeras e equipamentos de monitoramento.'
              : isSCA
                ? '* A manutenção preventiva de Controle de Acesso (SCA) visa assegurar o correto funcionamento de leitoras, eletroímãs, botoeiras, fontes e controladoras, mantendo a integridade da segurança física patrimonial.'
                : isBMS
                  ? '* A manutenção preventiva deve assegurar a operacionalidade contínua dos sistemas de automação predial, medição de energia e utilidades, registrando em relatório quaisquer desvios operacionais.'
                  : '* Conforme NBR 17240 – A manutenção preventiva deve garantir que o sistema de detecção e alarme de incêndio esteja em pleno funcionamento, visando registrar em relatório suas restrições ou falhas.'}
          </p>

          {/* ---- BOTÃO DE AÇÃO ---- */}
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-4 text-white font-bold rounded-xl shadow-xl text-sm uppercase tracking-wider transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 ${
              isLoading
                ? 'bg-slate-400 cursor-not-allowed shadow-none'
                : deveAbrirOS
                  ? 'bg-gradient-to-r from-red-900 to-red-700 shadow-red-900/30 hover:from-red-800 hover:to-red-600 active:scale-[0.98]'
                  : isSCA
                    ? 'bg-gradient-to-r from-emerald-600 to-green-700 shadow-emerald-600/30 hover:from-emerald-500 hover:to-green-600 active:scale-[0.98]'
                    : isBMS
                      ? 'bg-gradient-to-r from-cyan-600 to-sky-700 shadow-cyan-600/30 hover:from-cyan-500 hover:to-sky-600 active:scale-[0.98]'
                      : 'bg-gradient-to-r from-red-600 to-red-800 shadow-red-500/30 hover:from-red-500 hover:to-red-700 active:scale-[0.98]'
            }`}
          >
            {isLoading ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                Processando...
              </>
            ) : deveAbrirOS ? (
              <>
                <AlertTriangle size={18} />
                Salvar Preventiva e Abrir OS
              </>
            ) : (
              <>
                <Save size={18} />
                Salvar Preventiva
              </>
            )}
          </button>
        </form>

        {/* ---- TOAST NOTIFICATION ---- */}
        {submitStatus && (
          <div
            className={`fixed top-6 right-6 z-[60] max-w-md px-6 py-4 rounded-xl shadow-2xl animate-slide-in ${
              submitStatus.type === 'success'
                ? 'bg-emerald-600 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            <div className="flex items-start gap-3">
              <span className="text-xl mt-0.5">{submitStatus.type === 'success' ? '✅' : '❌'}</span>
              <div>
                <p className="font-semibold text-sm">
                  {submitStatus.type === 'success' ? 'Sucesso!' : 'Erro'}
                </p>
                <p className="text-sm opacity-90 mt-0.5">{submitStatus.message}</p>
              </div>
              <button
                onClick={() => setSubmitStatus(null)}
                className="ml-auto text-white/70 hover:text-white text-lg leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Inputs de arquivo ocultos (Câmera com capture vs Galeria sem capture) */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Modal / Bottom-Sheet de Seleção da Origem da Foto (Câmera vs Galeria) */}
        {photoSourceModalSlot && (
          <div
            className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
            onClick={() => setPhotoSourceModalSlot(null)}
          >
            <div
              className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4 animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabeçalho */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">
                    {photoSourceModalSlot === 1 ? 'Foto 01 (Geral)' : 'Foto 02 (Teste/Detalhe)'}
                  </h4>
                  <p className="text-xs text-slate-500">Escolha a origem da imagem</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPhotoSourceModalSlot(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Opções de Origem */}
              <div className="grid grid-cols-1 gap-2.5">
                {/* Opção 1: Câmera ao Vivo */}
                <button
                  type="button"
                  onClick={handleTriggerCamera}
                  className="flex items-center gap-3.5 p-3.5 rounded-xl border border-slate-200 hover:border-red-400 hover:bg-red-50/50 bg-white transition-all text-left group cursor-pointer shadow-xs active:scale-[0.99]"
                >
                  <div className="w-11 h-11 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Camera size={22} />
                  </div>
                  <div className="flex-1">
                    <span className="text-xs font-bold text-slate-800 block group-hover:text-red-700">
                      Tirar Foto (Câmera)
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Abrir a câmera do dispositivo para fotografar agora
                    </span>
                  </div>
                </button>

                {/* Opção 2: Galeria do Dispositivo */}
                <button
                  type="button"
                  onClick={handleTriggerGallery}
                  className="flex items-center gap-3.5 p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 bg-white transition-all text-left group cursor-pointer shadow-xs active:scale-[0.99]"
                >
                  <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <ImageIcon size={22} />
                  </div>
                  <div className="flex-1">
                    <span className="text-xs font-bold text-slate-800 block group-hover:text-blue-700">
                      Escolher da Galeria / Arquivos
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Selecionar foto já tirada ou salva no aparelho
                    </span>
                  </div>
                </button>
              </div>

              {/* Ações Extras se já houver foto anexada */}
              {((photoSourceModalSlot === 1 && preview1) || (photoSourceModalSlot === 2 && preview2)) && (
                <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const currentImg = photoSourceModalSlot === 1 ? preview1 : preview2;
                      setSelectedZoomImage(currentImg);
                      setPhotoSourceModalSlot(null);
                    }}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <Eye size={15} />
                    Visualizar Foto
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(photoSourceModalSlot)}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-red-200 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer"
                  >
                    <Trash2 size={15} />
                    Remover Foto
                  </button>
                </div>
              )}

              {/* Botão Cancelar */}
              <button
                type="button"
                onClick={() => setPhotoSourceModalSlot(null)}
                className="w-full py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Modal de Zoom em Tela Cheia */}
        {selectedZoomImage && (
          <div
            className="fixed inset-0 z-70 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setSelectedZoomImage(null)}
          >
            <div className="relative max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
              <img src={selectedZoomImage} alt="Evidência Ampliada" className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl object-contain" />
              <button
                type="button"
                onClick={() => setSelectedZoomImage(null)}
                className="absolute -top-3 -right-3 p-2 bg-white text-slate-900 rounded-full shadow-lg hover:bg-slate-200 transition-colors cursor-pointer"
                title="Fechar"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
