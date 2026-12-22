export interface KnowledgeArticle {
  id: string;
  title: string;
  keywords: string[];
  summary: string;
  points: string[];
}

export const LOCAL_KNOWLEDGE_BASE: KnowledgeArticle[] = [
  {
    id: 'android_battery',
    title: 'Economia de bateria no Android 5 a 16',
    keywords: ['android', 'bateria', 'economia', 'energia', 'consumo', 'carregamento', 'celular', 'antigo'],
    summary:
      'Reduzir brilho, animações e processos em segundo plano é a forma mais eficiente de prolongar a autonomia em qualquer versão do Android.',
    points: [
      'Use o modo escuro em telas OLED/AMOLED para reduzir o consumo dos pixels.',
      'Ative o perfil Ultra eco do Nano Mech para desativar animações e efeitos de desfoque.',
      'Evite manter muitos serviços em segundo plano e prefira aplicativos PWA leves sem downloads pesados.',
      'Desative Wi-Fi, Bluetooth e GPS quando não estiver utilizando.',
      'Manter a carga entre 20% e 80% ajuda a preservar a vida útil da bateria ao longo dos anos.',
    ],
  },
  {
    id: 'pwa_vs_native',
    title: 'Comparativo: PWA vs Aplicativo Android Nativo',
    keywords: ['pwa', 'nativo', 'apk', 'comparacao', 'diferenca', 'android', 'offline', 'armazenamento', 'leve'],
    summary:
      'PWAs oferecem instalação rápida, funcionamento offline via cache e compatibilidade ampla com quase nenhum consumo de espaço em comparação a apps nativos pesados.',
    points: [
      'Espaço em disco: PWA usa poucos megabytes; apps nativos costumam passar de 100 MB.',
      'Offline: ambos suportam armazenamento local persistente (IndexedDB no PWA).',
      'Compatibilidade: PWA funciona em navegadores de Android 5 a 16 e computadores sem recompilar código.',
      'Bateria: interfaces estáticas e sem threads pesadas gastam menos energia que SDKs nativos complexos.',
      'Privacidade: tarefas locais no navegador evitam permissões invasivas do sistema operacional.',
    ],
  },
  {
    id: 'privacy_security',
    title: 'Privacidade e tarefas anônimas no dispositivo',
    keywords: ['privacidade', 'anonimo', 'seguranca', 'senha', 'dados', 'local', 'criptografia', 'protecao'],
    summary:
      'Executar operações sensíveis diretamente na memória RAM do navegador impede que textos, notas ou senhas passem por servidores externos.',
    points: [
      'Use o Modo anônimo do Nano Mech quando não quiser gravar histórico ou memórias.',
      'Prefira senhas aleatórias com pelo menos 16 caracteres misturando maiúsculas, números e símbolos.',
      'O rascunho efêmero é apagado automaticamente ao fechar ou recarregar a página.',
      'Faça backups manuais em JSON apenas em locais confiáveis.',
      'Sem APIs externas, suas perguntas nunca saem do aparelho (a menos que você ative a sincronização Google).',
    ],
  },
  {
    id: 'infinite_memory',
    title: 'Como funciona a memória infinita local',
    keywords: ['memoria', 'infinita', 'lembrar', 'cofre', 'indexacao', 'offline', 'busca', 'historico'],
    summary:
      'A memória infinita guarda fatos curtos no banco local IndexedDB (e opcionalmente no Firestore) e recupera apenas os mais relevantes para cada pergunta.',
    points: [
      'Diga "lembre que..." no chat para salvar automaticamente fatos e preferências.',
      'Pergunte "o que você sabe sobre..." ou "você lembra de..." para buscar no cofre.',
      'Tags e prioridade (1 a 5) ajudam a posicionar informações críticas no topo.',
      'Como não há modelo externo, a busca é determinística, instantânea e com custo zero de bateria.',
    ],
  },
  {
    id: 'productivity_planning',
    title: 'Planejamento em etapas curtas',
    keywords: ['planejar', 'plano', 'projeto', 'etapas', 'organizar', 'produtividade', 'tarefas', 'semana', 'checklist'],
    summary:
      'Dividir um objetivo grande em entregas semanais pequenas reduz atrasos e facilita acompanhar o progresso real.',
    points: [
      'Defina uma meta clara e mensurável antes de listar tarefas.',
      'Separe em 3 a 5 blocos curtos que possam ser concluídos individualmente.',
      'Priorize primeiro o item de maior impacto com menor esforço.',
      'Registre decisões importantes na Memória Infinita para retomá-las em qualquer dia.',
      'Revise o que funcionou ao fim de cada semana e ajuste o próximo passo.',
    ],
  },
  {
    id: 'solid_state_batteries',
    title: 'Baterias de estado sólido em smartphones',
    keywords: ['bateria', 'estado', 'solido', 'litio', 'tecnologia', 'smartphone', 'futuro', 'autonomia'],
    summary:
      'Baterias de estado sólido substituem o eletrólito líquido por material sólido, visando maior densidade energética e segurança térmica.',
    points: [
      'Vantagens principais: menor risco de superaquecimento e maior capacidade no mesmo volume.',
      'Desafios atuais: custo de fabricação elevado e durabilidade mecânica em ciclos longos.',
      'No curto prazo, muitas fabricantes combinam anodos de silício-carbono para aumentar a capacidade.',
      'Enquanto isso, otimizar software e reduzir processos em segundo plano gera ganhos imediatos.',
    ],
  },
  {
    id: 'finance_basics',
    title: 'Organização financeira básica',
    keywords: ['dinheiro', 'financas', 'orcamento', 'economizar', 'juros', 'porcentagem', 'reserva', 'gastos'],
    summary:
      'Controlar receitas, despesas fixas e criar uma reserva de emergência simples evita dívidas e melhora a previsibilidade.',
    points: [
      'Regra simples de partida: 50% essenciais, 30% objetivos pessoais e 20% reserva.',
      'Você pode calcular porcentagens direto no chat, como "15% de 1200" ou "2500 * 1.1".',
      'Registre metas financeiras na Memória Infinita para acompanhar seus valores ao longo do tempo.',
    ],
  },
  {
    id: 'study_methods',
    title: 'Métodos eficazes de estudo e revisão',
    keywords: ['estudar', 'estudo', 'aprender', 'revisao', 'foco', 'pomodoro', 'resumo', 'prova'],
    summary:
      'Prática ativa e revisões espaçadas superam releitura passiva na retenção de conteúdo a longo prazo.',
    points: [
      'Estude em blocos de 25 minutos seguidos de 5 minutos de pausa (Pomodoro).',
      'Escreva resumos curtos com suas próprias palavras e salve na Memória Infinita.',
      'Use o modo "resuma: seu texto" no chat para extrair as frases-chave rapidamente.',
    ],
  },
];
