/**
 * tenants.js — Configuração Multi-Tenant
 *
 * Centraliza todas as configurações específicas de cada shopping (tenant)
 * e o mapeamento de permissões por e-mail (RBAC hardcoded).
 *
 * Para adicionar um novo shopping:
 *   1. Adicione uma entrada em `shoppings` com os dados do SharePoint/Excel
 *   2. Adicione os e-mails dos técnicos autorizados em `permissions`
 */

// -----------------------------------------------
// Dicionário de Shoppings (Tenants)
// -----------------------------------------------
const shoppings = {
  'riomar-recife': {
    name: 'Shopping RioMar Recife',
    region: 'Nordeste',
    logo: '/logo_riomar_recife.png',
    listaSDAI: '2024-6-1361-SDAI-Shopping Riomar Recife',
    listaBMS: '2024-6-1361-BMS-Shopping Riomar Recife',
    excelLojasUrl: 'https://torrescx-my.sharepoint.com/:x:/g/personal/msantos_torrescx_com_br/IQBfN8g4jixWQZEVBdGxBqpOAdzKmnnqf37pdxWv8UftGLM',
    ccEmails: ['msantos@torrescx.com.br', 'ccco.manutencao@riomarrecife.com.br'],
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQBlgDpkL1BhSYMsWsEGiYA8AVaej4mTPeNeQIjIGngv-_k',
    listaHistoricoPreventivas: 'SHOPPING_RIOMAR_RECIFE_PREVENTIVAS_SDAI_2026',
    // Preventivas Área Comum (BMS)
    excelPreventivasBmsUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQAQgCldgpX-SoKeKX6pMqpuAdw8G95651DaO0CelOVtm8w',
    listaHistoricoPreventivasBms: 'SHOPPING_RIOMAR_RECIFE_PREVENTIVAS_BMS_2026',
    // Preventivas Área Comum (SCA)
    excelPreventivasScaUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQCav1rTYpkpR40BF4zsTEMHAeuhAXjhUP1zn4SQ44uNIWU',
    listaHistoricoPreventivasSca: 'SHOPPING_RIOMAR_RECIFE_PREVENTIVAS_SCA_2026',
    listaCorretivas: 'CC-2024-6-1361-MAN-SHOP_RIOMAR_RECIFE',
    listaCorretivasBms: 'CC-2024-6-1361-MAN-SHOP_RIOMAR_RECIFE',
    listaCorretivasSca: 'CC-2024-6-1361-MAN-SHOP_RIOMAR_RECIFE',
    // Responsável Shopping padrão (usado como default nos formulários)
    responsavelShopping: {
      sdai: {
        solicitante: 'Flávia Barbosa',
        telefone: '81992643095',
        email: 'flavia.barbosa@riomarrecife.com.br',
      },
      bms: {
        solicitante: 'José Gabriel',
        telefone: '81992643095',
        email: 'jose.gabriel@riomarrecife.com.br',
      },
      sca: {
        solicitante: 'Flávia Barbosa',
        telefone: '81992643095',
        email: 'flavia.barbosa@riomarrecife.com.br',
      },
    },
  },
  'riomar-kennedy': {
    name: 'Shopping RioMar Kennedy',
    region: 'Nordeste',
    logo: '/logo_riomar_kennedy.png',
    listaSDAI: '2021-5-491-SDAI-Shopping Riomar Kennedy',
    listaBMS: '2021-5-491-BMS-Shopping Riomar Kennedy',
    excelLojasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQCd4pgWXkNERZTurFywc0WfAWsywZVNZDcVOdXxszKxUQA',
    ccEmails: ['carlos.gueiros@torrescx.com.br'],
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQB_IKmy7-TIQZmRry4ps9i7AeW0i99QFF8sQKRZBr9-yek',
    listaHistoricoPreventivas: 'RIOMAR_KENNEDY_PREVENTIVAS_2026',
    // Preventivas Área Comum (BMS)
    excelPreventivasBmsUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQBm6crJuC7QTJm1rkby-L2hAeDV1JCDOiC-xjvujygWwao',
    listaHistoricoPreventivasBms: 'RIOMAR_KENNEDY_PREVENTIVAS_BMS_2026',
    listaCorretivas: 'CC-2021-5-491-Riomar Kennedy',
    listaCorretivasBms: 'CC-2021-5-491-Riomar Kennedy',
    responsavelShopping: {
      sdai: {
        solicitante: 'Maria Eugenia',
        telefone: '8592267150',
        email: 'eugenia.lyra@riomarkennedy.com.br',
      },
      bms: {
        solicitante: 'Maria Eugenia',
        telefone: '8592267150',
        email: 'eugenia.lyra@riomarkennedy.com.br',
      },
    },
  },
  'shopping-recife': {
    name: 'Shopping Recife',
    region: 'Nordeste',
    logo: '/logo_shopping_recife.png',
    listaSDAI: '2026-3-180-SDAI-Shopping Recife SDAI',
    listaBMS: '2026-3-180-BMS-Shopping Recife BMS',
    excelLojasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQA1oFdc24rWTKKUi_82HSrIAYCtEH7wdEc21YIgpj02lMc',
    ccEmails: ['carlos.gueiros@torrescx.com.br'],
    // Preventivas Área Comum
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQC-hCLGu4DFT6GWq9cwgBu5AX-SlKeodD-HTPTQ7o-AiGg',
    listaHistoricoPreventivas: 'SHOPPING_RECIFE_PREVENTIVAS_2026',
    listaCorretivas: 'CC-2026-3-180-MAN-SHOP_RECIFE',
    responsavelShopping: {
      sdai: {
        solicitante: 'Roberto Santana',
        telefone: '81989340130',
        email: 'roberto.santana@shoppingrecife.com.br',
      },
      bms: {
        solicitante: 'Roberto Santana',
        telefone: '81989340130',
        email: 'roberto.santana@shoppingrecife.com.br',
      },
    },
  },
  'shopping-guararapes': {
    name: 'Shopping Guararapes',
    region: 'Nordeste',
    logo: '/logo_shopping_guararapes.png',
    listaSDAI: '2026-1-1765-SDAI-GUARARAPES SHOPPING',
    listaBMS: '2026-1-1765-BMS-GUARARAPES SHOPPING',
    excelLojasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQBHpqCvw4i8RJHroFbfTUOGAdLR3yvlO-9xv0cb_Sk8_sw',
    ccEmails: ['carlos.gueiros@torrescx.com.br'],
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQA5YLv6hEgeSpDMuoDO2Fb9ARwv4Jg64Mu9jCbrwBTPRoM',
    listaHistoricoPreventivas: 'SHOPPING_GUARARAPES_PREVENTIVAS_2026',
    // Preventivas Área Comum (BMS)
    excelPreventivasBmsUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQD9ZqwTvoOPQrSoZq9-tNjjATFpy7SH4MdYZa5buqm4A0o',
    listaHistoricoPreventivasBms: 'SHOPPING_GUARARAPES_PREVENTIVAS_BMS_2026',
    listaCorretivas: 'CC-2026-1-1765-MAN-SH-GUARARAPES',
    listaCorretivasBms: 'CC-2026-1-1765-MAN-SH-GUARARAPES',
    responsavelShopping: {
      sdai: {
        solicitante: 'Edielison Santos',
        telefone: '8194538848',
        email: 'edielison.santos@shopping-guararapes.com.br',
      },
      bms: {
        solicitante: 'Edielison Santos',
        telefone: '8194538848',
        email: 'edielison.santos@shopping-guararapes.com.br',
      },
    },
  },
  'riomar-aracaju': {
    name: 'Shopping RioMar Aracaju',
    region: 'Nordeste',
    logo: '/logo_shopping_riomar_aracaju.png',
    listaSDAI: null,
    listaBMS: '2018-6-26-BMS-Shopping Aracaju BMS',
    excelLojasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQDq52YdifuhT4uSJjYlkAVhAe9BOkesEAGjPzZjsaqFxBI',
    ccEmails: ['carlos.gueiros@torrescx.com.br'],
    // Preventivas Área Comum (BMS)
    excelPreventivasBmsUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQDJqR5h3bx1SZ4nfyu70gL-AYnDvq9KFYV3hm9oPMHGxSs',
    listaHistoricoPreventivasBms: 'RIOMAR_ARACAJU_PREVENTIVAS_BMS_2026',
    listaCorretivas: 'CC-2018-6-26-MAN-RIOMAR-AJU-BMS',
    listaCorretivasBms: 'CC-2018-6-26-MAN-RIOMAR-AJU-BMS',
    responsavelShopping: {
      sdai: null,
      bms: {
        solicitante: 'Elenilson Santos',
        telefone: '79981115949',
        email: 'elenilson.santos@riomararacaju.com.br',
      },
    },
  },
  'salvador-norte': {
    name: 'Salvador Norte Shopping',
    region: 'Nordeste',
    logo: '/logo_salvador_norte_shooping.png',
    listaSDAI: null,
    listaBMS: '2024-4-1323-BMS-SALVADOR NORTE SHOPPING',
    excelLojasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQAwhQWZqG_FS6MN5OeMh7JrAe0YVRX-VcW_is1Dgfy3Xyo',
    ccEmails: ['rafael.teixeira@torrescx.com.br'],
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQCvuYCgnjCqQpbKdU7tBghuATINDi027SO_KsOy97i-qg4',
    listaHistoricoPreventivas: 'SALVADOR_NORTE_SHOPPING_PREVENTIVAS_2026',
    // Preventivas Área Comum (BMS)
    excelPreventivasBmsUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQAXVWCNHcMSS64aOkzjee8yASYs8FBwfzzxLt1CHR9ub6w',
    listaHistoricoPreventivasBms: 'SALVADOR_NORTE_PREVENTIVAS_BMS_2026',
    listaCorretivas: 'CC-2024-4-1323-MAN-S_NORTE_SALVAD-MANUTENCAO',
    listaCorretivasBms: 'CC-2024-4-1323-MAN-S_NORTE_SALVAD-MANUTENCAO',
    responsavelShopping: {
      sdai: null, // TODO: Configurar responsável SDAI
      bms: {
        solicitante: 'Alan Oliveira',
        telefone: '7184061745',
        email: 'alan.oliveira@salvadornorteshopping.com.br',
      },
    },
  },
  'empresarial-rui-barbosa': {
    name: 'Empresarial Rui Barbosa',
    region: 'Nordeste',
    logo: '/logo_empresarial_rui_barbosa.png',
    listaSDAI: '2024-3-1308-MAN-EMPESARIAL RUI BARBOSA_SDAI',
    listaBMS: null,
    excelLojasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQAgZxlwUfGqS46TJZ4Ku1fbAa55hBxDMhATaIskhS3m0KY',
    ccEmails: ['carlos.gueiros@torrescx.com.br'],
    // Preventivas Área Comum
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQBpZfxChC-GQb5b1NAJ5oTXAQO8f3MiqDm4K4DPlVnFgNQ',
    listaHistoricoPreventivas: 'EMPRESARIAL_RUI_BARBOSA_PREVENTIVAS_2026',
    listaCorretivas: 'CC-2024-3-1308-MAN-EMPESARIAL RUI BARBOSA',
    responsavelShopping: {
      sdai: {
        solicitante: 'Karen Nascimento',
        telefone: null, // TODO: Configurar telefone
        email: 'ruibarbosa.supervisor@innova.net.br',
      },
      bms: null,
    },
  },
  'empresarial-cicero-dias': {
    name: 'Empresarial Cicero Dias',
    region: 'Nordeste',
    logo: '/logo_empresarial_cicero_dias.png',
    listaSDAI: '2021-11-656-SDAI-MAN-CD-SISTEMAS',
    listaBMS: null,
    excelLojasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQCLpesnBCgqRr9YPpgSksNxAR6NLfo6l-p6fNq0TFL2ccE',
    ccEmails: ['carlos.gueiros@torrescx.com.br'],
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQBE0wOaCrU0Q7YqeNP7WDbcAfTA7qILZ6QWmHFKC_nZ5hM',
    listaHistoricoPreventivas: 'EMPRESARIAL_CICERO_DIAS_PREVENTIVAS_2026',
    // Preventivas Área Comum (Híbrido: BMS / SCA / CFTV)
    excelPreventivasBmsScaCftvUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQBLKDnSkU2hRZuG3THvWjhcAVuQ07ZO7PDgAOpTYe76tPw',
    listaHistoricoPreventivasBmsScaCftv: 'EMPRESARIAL_CICERO_DIAS_PREVENTIVAS_BMS_SCA_CFTV',
    listaCorretivas: 'CC-2021-11-656-MAN-CD-SISTEMAS',
    listaCorretivasBmsScaCftv: 'CC-2021-11-656-MAN-CD-SISTEMAS',
    responsavelShopping: {
      sdai: {
        solicitante: 'Maria Raquel',
        telefone: null,
        email: 'acaciogil.gerente@innova.net.br',
      },
      bms: {
        solicitante: 'Maria Raquel',
        telefone: null,
        email: 'acaciogil.gerente@innova.net.br',
      },
    },
  },
  'empresarial-kronos': {
    name: 'Empresarial Kronos',
    region: 'Nordeste',
    logo: '/logo_empresarial_kronos.png',
    listaSDAI: '2024-11-1485-SDAI-MAN-EMPRESARIA KRONOS',
    listaBMS: null,
    excelLojasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQCspYLiTUs8QYChJjpHh-nJAfK8sMnMLa5INs5MUntGGkg',
    ccEmails: ['carlos.gueiros@torrescx.com.br'],
    // Preventivas Área Comum
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQDQuNIpkmd3ToZpxeiF65MLAUDt-y65eyAXffLDCY26l4U',
    listaHistoricoPreventivas: 'EMPRESARIA_KRONOS_PREVENTIVAS_2026',
    listaCorretivas: 'CC-2024-11-1485-MAN-EMPRESARIA KRONOS',
    responsavelShopping: {
      sdai: {
        solicitante: 'Eunice',
        telefone: null,
        email: 'kronosemp@gmail.com',
      },
      bms: null,
    },
  },
  'plaza-shopping-recife': {
    name: 'Plaza Shopping Recife',
    region: 'Nordeste',
    logo: '/logo_plaza_shopping.png',
    listaSDAI: '2026-7-1915-SDAI-MAN-PLAZA-SHOPPING',
    listaBMS: null,
    excelLojasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQB7_W8JJcfzSL1Neim_8u2DAakqtl4ObavzsxzZr9Oi1vc',
    invertLojasLuc: true,
    ccEmails: ['carlos.gueiros@torrescx.com.br'],
    // Preventivas Área Comum
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQBhbDTws8GzS6kq00qlSb8YAS9lPczI7_VJSGK1wtcSnwQ',
    listaHistoricoPreventivas: 'PLAZA_SHOPPING_PREVENTIVAS_2026',
    listaCorretivas: 'CC-2026-7-1915-MAN-PLAZA-SHOPPING',
    responsavelShopping: {
      sdai: {
        solicitante: 'Teste',
        telefone: null,
        email: 'teste@teste.com.br',
      },
      bms: null,
    },
  },
  'jcpm-trade-center': {
    name: 'JCPM Trade Center',
    region: 'Nordeste',
    logo: '/logo_jcpm_trade_center.png',
    listaSDAI: null,
    listaBMS: null,
    excelLojasUrl: null,
    ccEmails: ['carlos.gueiros@torrescx.com.br'],
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQAvYiycwgZVS7YMOqqwDyZiAUAxZoU1suQ65QmbFO5DwZg',
    listaHistoricoPreventivas: 'JCPM_TRADE_CENTER_PREVENTIVAS_2026',
    // Preventivas Área Comum (BMS)
    excelPreventivasBmsUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQD2iQ3vMcpWQYfnMaFb3v4UATyR_KqRmM8Cqiea8h4hrq0',
    listaHistoricoPreventivasBms: 'JCPM_TRADE_CENTER_PREVENTIVAS_BMS_2026',
    listaCorretivas: 'CC-2021-10-634-MAN-JCPM-TRADE-BMS-SDAI',
    listaCorretivasBms: 'CC-2021-10-634-MAN-JCPM-TRADE-BMS-SDAI',
    responsavelShopping: {
      sdai: null,
      bms: null,
    },
  },
  'beach-class': {
    name: 'Beach Class',
    region: 'Nordeste',
    logo: '/logo_beach_class.png',
    listaSDAI: null,
    listaBMS: null,
    excelLojasUrl: null,
    ccEmails: ['carlos.gueiros@torrescx.com.br'],
    // Preventivas Área Comum
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQDSnijnH1tIQ4Mdjhr-moJ0AWiBww27AUeY-c4t27zeecQ',
    listaHistoricoPreventivas: 'BEACH_CLASS_PREVENTIVAS_2026',
    listaCorretivas: 'CC-2021-10-630-SDAI-BEACH CLASS CONVENTION',
    responsavelShopping: {
      sdai: null,
      bms: null,
    },
  },
  'teatro-riomar-recife': {
    name: 'Teatro RioMar Recife',
    region: 'Nordeste',
    logo: '/logo_teatro_riomar_recife.png',
    listaSDAI: null, // Sem inspeção de lojas
    listaBMS: null,
    excelLojasUrl: null, // Sem inspeção de lojas
    ccEmails: ['carlos.gueiros@torrescx.com.br'],
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQAre1zBmFH0R5PsHlohP8hBAcYS7CwXE-Z4diHldldxzUk',
    listaHistoricoPreventivas: 'TEATRO_RIOMAR_RECIFE_PREVENTIVAS_2026',
    listaCorretivas: 'CC-2025-2-1536-MAN-TEATRO_RIOMAR-SDAI',
    // Matriz Mestra com descrições repetidas: identifica o dispositivo pela TAG (Pavimento + Laço)
    // e só marca "sim" no Excel após validar a duplicidade no List de histórico.
    preventivasChaveTag: true,
    responsavelShopping: {
      sdai: null, // TODO: Configurar responsável SDAI
      bms: null,
    },
  },
  'moinho-recife': {
    name: 'Moinho Recife',
    region: 'Nordeste',
    logo: '/logo_moinhorecife.png',
    listaSDAI: null,
    listaBMS: null,
    excelLojasUrl: null,
    ccEmails: [],
    // Preventivas Área Comum (BMS)
    excelPreventivasBmsUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQBrxEYbJQ61T4FLTq-bEpZBAZ0OcM7Y3DFM1dsn-zLPHlE',
    listaHistoricoPreventivasBms: 'MOINHO_RECIFE_PREVENTIVAS_BMS',
    listaCorretivas: 'CC-2024-9-1426-MAN-MOINHO-RECIFE-BMS',
    listaCorretivasBms: 'CC-2024-9-1426-MAN-MOINHO-RECIFE-BMS',
    responsavelShopping: {
      sdai: null,
      bms: null,
    },
  },
  'gran-tower-shopping': {
    name: 'Grand Tower Shopping',
    region: 'Nordeste',
    logo: '/logo_grandtowershopping.png',
    listaSDAI: '2025-6-1593-SDAI-Grandtower',
    listaBMS: null,
    excelLojasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQAp9y9gN2u2TK5C6HuZ3j0kARI5VVSfMy4KsNt2DQ-E4Zg',
    ccEmails: [],
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQAtis4nKw7YRLokr5EorUi5Abj0rR_BA1W1mer2QHI28kc',
    listaHistoricoPreventivas: 'GRANTOWER_PREVENTIVAS_SDAI',
    listaCorretivas: 'CC-2025-6-1593-MAN-GRANTOWER-SHOPPING',
    responsavelShopping: {
      sdai: null,
      bms: null,
    },
  },
  'siemens': {
    name: 'Siemens Anhanguera',
    region: 'Sudeste',
    logo: '/logo_siemens.png',
    listaSDAI: null, // Sem inspeção SDAI de lojas
    listaBMS: null, // BMS em breve
    excelLojasUrl: null, // Sem inspeção de lojas
    ccEmails: [], // Sem inspeção SDAI/BMS de lojas: sem cópia de e-mail
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQCtIMAaIpZwSqa04rT7KQU7AcS5arioCj0qIkukQHY52bo',
    listaHistoricoPreventivas: 'SIEMENS_ANHANGUERA_PREVENTIVAS_SDAI_2026',
    listaCorretivas: 'CC-2019-5-127-MAN-SIEMENS SDAI',
    novaCorretivaUrl: 'https://torrescx.sharepoint.com/:l:/s/Manutencao/JADsXIxGQKw8RogPsPqBmN2hAWq0VrUsWRyc57udJW8y1Kk?nav=YzdjZWYzODAtNDM0Yy00Yzc3LWI1ODgtYjkxZjVhZjc3MDM3',
    responsavelShopping: {
      sdai: null, // TODO: Configurar responsável SDAI
      bms: null,
    },
  },
  'ecourbis': {
    name: 'Ecourbis',
    region: 'Sudeste',
    logo: '/logo_ecourbis.png',
    listaSDAI: null, // Sem inspeção SDAI de lojas
    listaBMS: null, // Sem inspeção BMS de lojas
    excelLojasUrl: null, // Sem inspeção de lojas
    ccEmails: [], // Sem inspeção SDAI/BMS de lojas: sem cópia de e-mail
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQBFK_h-uYABTpGWxg4HwwW_Adk-kZx1-YG4o8xYh-7KMAM',
    listaHistoricoPreventivas: 'ECOURBIS_PREVENTIVAS_SDAI_2026',
    // Preventivas Área Comum (BMS)
    excelPreventivasBmsUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQCxulbNWly3S6F2hF0nlC2PAeQ2B86B3rAe4ompAf_2ZLA',
    listaHistoricoPreventivasBms: 'ECOURBIS_PREVENTIVAS_BMS_2026',
    // Preventivas Área Comum (CFTV)
    excelPreventivasCftvUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQDXvU2cmmasTq_PQ9txwBLPAVFRvxZ8Uel_7PtVPfxEDsQ',
    listaHistoricoPreventivasCftv: 'ECOURBIS_PREVENTIVAS_CFTV_2026',
    // Preventivas Área Comum (SCA)
    excelPreventivasScaUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQA747fibKTQSYVK_0rFfWyBAb0m1PSt5nujd3U0eZirSxw',
    listaHistoricoPreventivasSca: 'ECOURBIS_PREVENTIVAS_SCA_2026',
    listaCorretivas: 'CC-2023-3-1006-MAN-ECOURBIS-MANUTENCAO',
    listaCorretivasBms: 'CC-2023-3-1006-MAN-ECOURBIS-MANUTENCAO',
    listaCorretivasCftv: 'CC-2023-3-1006-MAN-ECOURBIS-MANUTENCAO',
    listaCorretivasSca: 'CC-2023-3-1006-MAN-ECOURBIS-MANUTENCAO',
    novaCorretivaUrl: 'https://torrescx.sharepoint.com/:l:/s/Manutencao/JADj3MRczu2qSayKPUAzJpTMATo-g-C7-H0zsu-jlVuArxY?nav=NTk1M2NhYWQtZTY5My00YWQyLTkxYjgtMDhmMWM5ZDJmODkw',
    responsavelShopping: {
      sdai: null, // TODO: Configurar responsável SDAI
      bms: null,
    },
  },
  'radisson-vila-olimpia': {
    name: 'Radisson Vila Olimpia',
    region: 'Sudeste',
    logo: '/logo_radisson.png',
    listaSDAI: null, // Sem inspeção SDAI de lojas
    listaBMS: null,
    excelLojasUrl: null, // Sem inspeção de lojas
    ccEmails: [], // Sem inspeção SDAI/BMS de lojas: sem cópia de e-mail
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQDEPxoLpfMsQadPnc7rpe9VAbA0xKr254KBY5MPkYGvTqs',
    listaHistoricoPreventivas: 'RADISSON_PREVENTIVAS_SDAI_2026',
    listaCorretivas: 'CC-2026-5-1867-MAN-RADISSON-HOTEL',
    novaCorretivaUrl: 'https://torrescx.sharepoint.com/:l:/s/Manutencao/JABa-XXU3ndoT64881DeszJDAfMZJAyup7LOFd2xN4TboX4?nav=MjY4YzIyMjQtNTgyMS00MjkyLTkxZGQtZGFiNDdkYzA2YzYz',
    responsavelShopping: {
      sdai: null, // TODO: Configurar responsável SDAI
      bms: null,
    },
  },
  'white-martins-cubatao': {
    name: 'White Martins Cubatão',
    region: 'Sudeste',
    logo: '/logo_white_martins.png',
    listaSDAI: null, // Sem inspeção SDAI de lojas
    listaBMS: null,
    excelLojasUrl: null, // Sem inspeção de lojas
    ccEmails: [], // Sem inspeção SDAI/BMS de lojas: sem cópia de e-mail
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQCiNtHCJTFpQ6DbXa7nRDKqAYANfdEDrHyb_MBog2F2R3M',
    listaHistoricoPreventivas: 'WHITE_MARTINS_PREVENTIVAS_SDAI_2026',
    listaCorretivas: 'CC-2026-4-1859-MAN-WHITE_MARTINS-SDAI',
    novaCorretivaUrl: 'https://torrescx.sharepoint.com/:l:/s/Manutencao/JAB6ZnukrUwhRrhCLK0ltrazAUjZlJDBjw3I3rml_CXZzWQ?nav=ZGQ3MDgxZDUtNDliMS00NDhmLTliZWYtMTg4NjVmZWFhOTA2',
    responsavelShopping: {
      sdai: null, // TODO: Configurar responsável SDAI
      bms: null,
    },
  },
  'park-embu-ii': {
    name: 'Park Embu II',
    region: 'Sudeste',
    logo: '/logo_parkembuII.png',
    listaSDAI: null,
    listaBMS: null,
    excelLojasUrl: null,
    ccEmails: [],
    listaCorretivas: 'CC-2024-3-1000-MAN-PARK-EMBU-II',
    novaCorretivaUrl: 'https://torrescx.sharepoint.com/:l:/s/Manutencao/JAC5auqRVpfQRoU2nvFiOS62AUq88g1bpzQuxvQIbVsOGko?nav=NGZjZjMxYTAtY2FmMi00ZDBkLTgwMmMtNDFmNTU1MGQ0NDc2',
    responsavelShopping: {
      sdai: null,
      bms: null,
    },
  },
  'tv-globo-sp': {
    name: 'TV Globo SP',
    region: 'Sudeste',
    logo: '/logo_globo.png',
    listaSDAI: null,
    listaBMS: null,
    excelLojasUrl: null,
    ccEmails: [],
    listaCorretivas: 'CC-2020-6-274-MAN-TVGLOBO-SP',
    novaCorretivaUrl: 'https://torrescx.sharepoint.com/:l:/s/Manutencao/JABOwnM9e6_CTbA5odAape8WAcEzssCpO2JDtrGVbhjE7zE?nav=ZDBiOWY5NzYtMWYxNy00NjgzLWIxN2MtY2Q0MzFiZmU5ZjJk',
    responsavelShopping: {
      sdai: null,
      bms: null,
    },
  },
  'janssen': {
    name: 'Janssen',
    region: 'Sudeste',
    logo: '/logo_janssen.png',
    listaSDAI: null,
    listaBMS: null,
    excelLojasUrl: null,
    ccEmails: [],
    // Preventivas Área Comum (BMS)
    excelPreventivasBmsUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQBBQU6oLxjKS7hdxg0H_o8bAQoaxo04mLVDBUzcGEmB5ZQ',
    listaHistoricoPreventivasBms: 'JANSSEN_PREVENTIVAS_BMS',
    listaCorretivas: 'CC-2024-6-1363-MAN-JANSSEN',
    listaCorretivasBms: 'CC-2024-6-1363-MAN-JANSSEN',
    novaCorretivaUrl: 'https://torrescx.sharepoint.com/:l:/s/Manutencao/JABi5tTAoPRMRbg4-1WodcyUAdNv_EG243aHW8LBHmIHYZ0?nav=YmRlNTVkYmQtNGQ0ZC00YTZmLWI1MWMtODFmMDBjZmJkZGQw',
    responsavelShopping: {
      sdai: null,
      bms: null,
    },
  },
  'sandoz': {
    name: 'Sandoz',
    region: 'Sul',
    logo: '/logo_sandoz.png',
    listaSDAI: null, // Sem inspeção SDAI de lojas
    listaBMS: null,
    excelLojasUrl: null, // Sem inspeção de lojas
    ccEmails: [], // Sem inspeção SDAI/BMS de lojas: sem cópia de e-mail
    // Preventivas Área Comum (SDAI)
    excelPreventivasUrl: 'https://torrescx.sharepoint.com/:x:/s/Manutencao/IQCP7Bfhiz0FTIOwyiegLN0KAfcUSor5O-XKni58fZEyNo4',
    listaHistoricoPreventivas: 'SANDOZ_PREVENTIVAS_SDAI_2026',
    listaCorretivas: 'CC-2019-10-182-MAN-SANDOZ-SDAI',
    novaCorretivaUrl: 'https://torrescx.sharepoint.com/:l:/s/Manutencao/JAAAf9MgnDsyR7zH4HoqGA3RARNSoNc8RNWLUTd5IjeRrqQ?nav=MjQ2ZDRmNTAtMmRmOS00ODlkLWI4NDYtNWNjNzcxNGM0NjY0',
    responsavelShopping: {
      sdai: null, // TODO: Configurar responsável SDAI
      bms: null,
    },
  },
};

// -----------------------------------------------
// Permissões RBAC por E-mail
// ['*'] = acesso total (master)
// ['riomar-recife'] = acesso apenas ao RioMar Recife
// -----------------------------------------------
const permissions = {
  'rafael.teixeira@torrescx.com.br': ['*'],
  'pedro.ricardolima@torrescx.com.br': ['shopping-recife'],
  'msantos@torrescx.com.br': ['*'],
  'antonio.cezar@torrescx.com.br': ['riomar-recife'],
  'alcy.silva@torrescx.com.br': ['riomar-recife'],
  'jonas.wanderley@torrescx.com.br': ['riomar-recife'],
  'carlos.gueiros@torrescx.com.br': ['riomar-kennedy', 'shopping-recife', 'shopping-guararapes', 'riomar-aracaju', 'empresarial-rui-barbosa', 'empresarial-cicero-dias', 'empresarial-kronos', 'plaza-shopping-recife', 'jcpm-trade-center', 'beach-class', 'riomar-recife', 'teatro-riomar-recife'],
  'david.teixeira@torrescx.com.br': ['riomar-kennedy'],
  'ruan.lima@torrescx.com.br': ['riomar-kennedy', 'shopping-recife', 'shopping-guararapes', 'riomar-aracaju', 'empresarial-rui-barbosa', 'empresarial-cicero-dias', 'empresarial-kronos', 'plaza-shopping-recife', 'jcpm-trade-center'],
  'leandro.araujo@torrescx.com.br': ['riomar-kennedy'],
  'abner.lopes@torrescx.com.br': ['riomar-kennedy'],
  'ananias.santana@torrescx.com.br': ['shopping-guararapes'],
  'daniel.baldez@torrescx.com.br': ['riomar-aracaju', 'empresarial-rui-barbosa', 'empresarial-cicero-dias', 'empresarial-kronos', 'plaza-shopping-recife', 'jcpm-trade-center', 'beach-class', 'teatro-riomar-recife', 'moinho-recife', 'gran-tower-shopping'],
  'arnaldo.justino@torrescx.com.br': ['riomar-aracaju', 'empresarial-rui-barbosa', 'empresarial-cicero-dias', 'empresarial-kronos', 'plaza-shopping-recife', 'jcpm-trade-center', 'beach-class', 'teatro-riomar-recife', 'moinho-recife', 'gran-tower-shopping'],
  'carlos.vinicius@torrescx.com.br': ['riomar-aracaju', 'empresarial-rui-barbosa', 'empresarial-cicero-dias', 'empresarial-kronos', 'plaza-shopping-recife', 'jcpm-trade-center', 'beach-class', 'teatro-riomar-recife', 'moinho-recife', 'gran-tower-shopping'],
  'marcos.torres@torrescx.com.br': ['*'],
  'adm.manut@torrescx.com.br': ['*'],
  'rafael.costal@torrescx.com.br': ['salvador-norte'],
  'joao.henrique@torrescx.com.br': ['salvador-norte'],
  'christopher.tavares@torrescx.com.br': ['plaza-shopping-recife'],
  'brian.celestino@torrescx.com.br': ['siemens', 'ecourbis', 'radisson-vila-olimpia', 'white-martins-cubatao', 'sandoz', 'park-embu-ii', 'tv-globo-sp', 'janssen'],
  'gabriel.furlanetto@torrescx.com.br': ['siemens', 'ecourbis', 'radisson-vila-olimpia', 'white-martins-cubatao', 'sandoz', 'park-embu-ii', 'tv-globo-sp', 'janssen'],
  'pedro.teixeira@torrescx.com.br': ['siemens', 'ecourbis', 'radisson-vila-olimpia', 'white-martins-cubatao', 'sandoz', 'park-embu-ii', 'tv-globo-sp', 'janssen'],
};

/**
 * Retorna os shoppings permitidos para um e-mail.
 * Se o e-mail tem ['*'], retorna todas as chaves de shoppings.
 * Se não está cadastrado, retorna array vazio.
 */
function getAllowedShoppings(email) {
  const normalizedEmail = (email || '').toLowerCase();
  const userPerms = permissions[normalizedEmail] || [];

  if (userPerms.includes('*')) {
    return Object.keys(shoppings);
  }

  // Filtra para retornar apenas tenants que realmente existem
  return userPerms.filter((tenant) => shoppings[tenant]);
}

/**
 * Verifica se um e-mail tem acesso a um tenant específico.
 */
function hasAccess(email, tenant) {
  const normalizedEmail = (email || '').toLowerCase();
  const userPerms = permissions[normalizedEmail] || [];
  return userPerms.includes('*') || userPerms.includes(tenant);
}

module.exports = { shoppings, permissions, getAllowedShoppings, hasAccess };
