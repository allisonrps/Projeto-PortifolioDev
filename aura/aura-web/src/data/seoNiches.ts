export interface NichePainVsSolution {
  pain: string;
  solution: string;
}

export interface NicheHighlight {
  badge: string;
  title: string;
  description: string;
  bullets: string[];
  image: string;
  imageAlt: string;
}

export interface NicheFaq {
  question: string;
  answer: string;
}

export interface NicheSeoPageData {
  slug: string;
  shortLabel: string;
  navTitle: string;
  cardSummary: string;
  accentColor: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  heroEyebrow: string;
  heroTitlePrefix: string;
  heroTitleGradient: string;
  heroTitleSuffix: string;
  heroSubtitle: string;
  heroImage: string;
  heroImageAlt: string;
  painTitle: string;
  painSubtitle: string;
  comparisons: NichePainVsSolution[];
  highlights: NicheHighlight[];
  faqs: NicheFaq[];
}

export const SITE_URL = 'https://aura-teacher.vercel.app';

export const NICHE_SEO_PAGES: NicheSeoPageData[] = [
  {
    slug: 'sistema-para-professor-de-ingles-e-idiomas',
    shortLabel: 'Inglês & Idiomas',
    navTitle: 'Sistema para Professor de Inglês e Idiomas',
    cardSummary:
      'Controle níveis (A1 ao C2), histórico de evolução por nível, turmas de conversação, aulas VIP, quizzes de gramática e Portal do Aluno sem senha.',
    accentColor: '#2563EB',
    metaTitle:
      'Sistema para Professor de Inglês e Idiomas Particular | Alunos, Níveis e Turmas — Aura',
    metaDescription:
      'Plataforma de gestão para professores particulares de inglês, espanhol e idiomas: organize alunos VIP e turmas de conversação, níveis A1–C2, histórico de evolução, fichas, quizzes online e mensalidades.',
    keywords: [
      'sistema para professor de inglês particular',
      'gestão para professor de idiomas',
      'plataforma para professor de inglês autônomo',
      'controle de alunos aulas de inglês',
      'portal do aluno professor de inglês',
      'turmas de conversação gestão',
      'fichas e exercícios de inglês online'
    ],
    heroEyebrow: 'Especial para Professores de Inglês, Espanhol, Francês e Idiomas',
    heroTitlePrefix: 'O sistema completo para ',
    heroTitleGradient: 'professores particulares de idiomas',
    heroTitleSuffix: ' escalarem suas aulas.',
    heroSubtitle:
      'Gerencie alunos VIP e turmas de conversação em um só lugar: estruture níveis (A1 ao C2), registre o histórico de evolução a cada mudança de nível, envie fichas de vocabulário e aplique quizzes online com correção automática.',
    heroImage: '/prints/materias_fichas.png',
    heroImageAlt: 'Gestão de matérias, níveis de inglês e fichas pedagógicas no sistema Aura',
    painTitle: 'Chega de espalhar links de Google Docs, PDFs no WhatsApp e planilhas de presença',
    painSubtitle:
      'Veja como o Aura profissionaliza a experiência do seu aluno de idiomas desde a primeira aula experimental.',
    comparisons: [
      {
        pain: 'Materiais de vocabulário e gramática perdidos no histórico do WhatsApp.',
        solution: 'Fichas pedagógicas organizadas por idioma e nível direto no Portal exclusivo do Aluno.'
      },
      {
        pain: 'Dificuldade para acompanhar quando o aluno avançou do A2 para o B1 e qual foi a média dele.',
        solution: 'Aba de Histórico de Níveis que salva automaticamente notas, média e período de cada etapa concluída.'
      },
      {
        pain: 'Turmas de conversação exigindo anotar aula e presença aluno por aluno.',
        solution: 'Módulo de Turmas com lista de chamada rápida, replicando horários e anotações e mantendo notas individuais.'
      },
      {
        pain: 'Cobrança manual constrangedora e falta de visão sobre mensalidades atrasadas.',
        solution: 'Painel financeiro claro com status de mensalidades mês a mês e faturamento por idioma.'
      }
    ],
    highlights: [
      {
        badge: 'Níveis & Evolução CEFR',
        title: 'Estruture do Básico ao Avançado (A1–C2) com histórico automático',
        description:
          'Cadastre seus idiomas e níveis personalizados. Quando seu aluno sobe de nível, o Aura arquiva automaticamente o ciclo anterior na linha do tempo do aluno e reinicia a média da nova etapa.',
        bullets: [
          'Histórico completo de níveis visível para o professor e no Portal do Aluno',
          'Emissão e armazenamento permanente de certificados ao concluir cada módulo',
          'Relatório de progresso em PDF ou Word para alunos corporativos ou pais'
        ],
        image: '/prints/aluno_aulas.png',
        imageAlt: 'Prontuário de aluno de inglês com controle de presença, nível e notas no Aura'
      },
      {
        badge: 'Homework & Quizzes Online',
        title: 'Envie exercícios de idioma por link com nota automática',
        description:
          'Monte atividades de múltipla escolha ou escrita (reading, grammar, writing) e libere no Portal do Aluno sem que ele precise criar senha.',
        bullets: [
          'Correção automática para questões objetivas e feedback nas discursivas',
          'Notas exibidas em círculos coloridos intuitivos no painel e no portal',
          'Exportação da prova ou lista de vocabulário em PDF e Word (.doc)'
        ],
        image: '/prints/editor_atividade.png',
        imageAlt: 'Editor de provas e exercícios online para aulas de inglês no Aura'
      }
    ],
    faqs: [
      {
        question: 'Posso gerenciar tanto alunos individuais (VIP) quanto grupos de conversação?',
        answer:
          'Sim! No Aura você cadastra seus alunos individuais e também cria Turmas (grupos ou duplas). Ao registrar uma aula ou horário na turma, tudo é sincronizado para os integrantes com lista de chamada, mantendo as notas e mensalidades individuais de cada aluno.'
      },
      {
        question: 'Consigo cadastrar vários idiomas como Inglês, Espanhol e Português para Estrangeiros?',
        answer:
          'Sim. Você pode criar quantas matérias/idiomas quiser, cada uma com seus próprios níveis (ex.: Beginner, Intermediate, B1, C1), fichas pedagógicas e modelos de avaliações.'
      },
      {
        question: 'Como funciona para alunos adultos ou empresas que pedem relatório de frequência?',
        answer:
          'Em um clique no perfil do aluno, você escolhe o período (mês atual, semestre ou personalizado), seleciona presença, resumo das aulas e notas, e exporta um relatório profissional em PDF ou Word (.doc).'
      }
    ]
  },
  {
    slug: 'sistema-para-professor-de-musica',
    shortLabel: 'Música & Instrumentos',
    navTitle: 'Sistema para Professor de Música Particular',
    cardSummary:
      'Ideal para aulas de violão, guitarra, piano, teclado, canto e bateria: agenda semanal recorrente, repertório no Portal do Aluno e mensalidades.',
    accentColor: '#7C3AED',
    metaTitle:
      'Sistema para Professor de Música Particular | Violão, Piano, Canto e Mensalidades — Aura',
    metaDescription:
      'Organize suas aulas particulares de música (violão, piano, teclado, canto, bateria): agenda fixa recorrente, controle de faltas e reposições, envio de repertório/fichas no Portal do Aluno e mensalidades.',
    keywords: [
      'sistema para professor de música',
      'controle de alunos aula de música',
      'gestão professor de violão piano canto',
      'agenda para professor de música particular',
      'controle de mensalidades aulas de música',
      'portal do aluno escola de música autônomo'
    ],
    heroEyebrow: 'Feito para Professores de Violão, Piano, Canto, Guitarra, Bateria e Teoria',
    heroTitlePrefix: 'Organize seus alunos e aulas de ',
    heroTitleGradient: 'música particular',
    heroTitleSuffix: ' sem perder o ritmo.',
    heroSubtitle:
      'Centralize sua grade semanal de horários, registre o que foi praticado em cada aula, disponibilize fichas de estudo e teoria musical no Portal do Aluno e mantenha todas as mensalidades em dia.',
    heroImage: '/prints/agenda.png',
    heroImageAlt: 'Agenda semanal recorrente para professor de música particular no sistema Aura',
    painTitle: 'Menos tempo cobrando mensalidade e remarcando horários, mais tempo ensinando música',
    painSubtitle:
      'Substitua cadernetas e planilhas improvisadas por uma plataforma elegante que valoriza o seu trabalho artístico e pedagógico.',
    comparisons: [
      {
        pain: 'Esquecer qual técnica, música ou escala o aluno estava treinando na semana passada.',
        solution: 'Registro rápido de observações por aula para retomar exatamente de onde parou.'
      },
      {
        pain: 'Conflitos na agenda entre aulas individuais e prática em conjunto/turmas.',
        solution: 'Agenda semanal inteligente com horários fixos recorrentes, pílula única de turma e bloqueio de feriados.'
      },
      {
        pain: 'Apostilas e exercícios teóricos perdidos pelo aluno durante a semana.',
        solution: 'Portal exclusivo do Aluno pelo celular com fichas de estudo, atividades e chat direto com o professor.'
      },
      {
        pain: 'Falta de clareza sobre quem já pagou a mensalidade do mês.',
        solution: 'Controle financeiro dedicado com alertas de pagamentos pendentes logo ao abrir o painel.'
      }
    ],
    highlights: [
      {
        badge: 'Agenda & Repertório de Aula',
        title: 'Grade fixa semanal e diário prático de evolução técnica',
        description:
          'Configure o dia e horário de cada estudante apenas uma vez. A cada encontro, marque presença ou falta e anote os exercícios técnicos, acordes ou repertório trabalhado.',
        bullets: [
          'Suporte completo a aulas individuais e turmas de prática coletiva ou teoria',
          'Cálculo automático de porcentagem de presença e horas lecionadas no mês',
          'Acesso fluido pelo celular, tablet na estante ou computador'
        ],
        image: '/prints/alunos.png',
        imageAlt: 'Carteira de alunos de música com indicadores de presença e desempenho no Aura'
      },
      {
        badge: 'Motivação & Retenção',
        title: 'Portal do Aluno personalizado, certificados e evolução por módulos',
        description:
          'Encante alunos e responsáveis com um portal moderno (com tema claro ou escuro) onde eles acompanham horários, fichas liberadas, certificados de nível e histórico de evolução.',
        bullets: [
          'Sem necessidade de login ou senha complicada para o estudante acessar',
          'Certificados digitais salvos permanentemente ao concluir etapas do curso',
          'Chat integrado com sua foto e nome profissional'
        ],
        image: '/prints/aluno_certificados.png',
        imageAlt: 'Portal do aluno com certificados e fichas de estudo musical no Aura'
      }
    ],
    faqs: [
      {
        question: 'Leciono mais de um instrumento (ex.: Violão, Guitarra e Teoria Musical). O Aura atende?',
        answer:
          'Perfeitamente. Você cria cada instrumento ou modalidade como uma matéria independente, organiza seus respectivos módulos/níveis (Iniciante, Intermediário, Harmonia Funcional, etc.) e filtra seus alunos e ganhos por instrumento.'
      },
      {
        question: 'Consigo usar o Aura pelo tablet ou celular durante a aula de música?',
        answer:
          'Sim! Toda a interface do Aura foi otimizada para celular, tablet e desktop, permitindo abrir o perfil do aluno, fazer chamada ou registrar a evolução da aula em segundos.'
      },
      {
        question: 'Posso emitir relatórios para pais de alunos crianças e adolescentes?',
        answer:
          'Sim. Você gera em 1 clique um relatório completo em PDF ou Word com a foto do aluno, frequência nas aulas de música, observações pedagógicas e evolução no período.'
      }
    ]
  },
  {
    slug: 'plataforma-para-reforco-escolar',
    shortLabel: 'Reforço Escolar & Exatas',
    navTitle: 'Plataforma para Reforço Escolar e Aulas Particulares',
    cardSummary:
      'Acompanhe alunos de Matemática, Português, Redação e Ciências com listas de exercícios online, notas e relatórios em PDF para enviar aos pais.',
    accentColor: '#059669',
    metaTitle:
      'Plataforma para Professor de Reforço Escolar, Matemática e Redação | Relatórios em PDF — Aura',
    metaDescription:
      'Sistema completo para professores de reforço escolar, matemática, redação e vestibulares: controle frequência, aplique simulados e listas online, acompanhe notas e gere relatórios em PDF para os pais.',
    keywords: [
      'plataforma para reforço escolar',
      'sistema para professor de reforço escolar',
      'gestão de alunos reforço escolar',
      'sistema para professor de matemática particular',
      'relatório de desempenho escolar para pais pdf',
      'controle de aulas de reforço e mensalidades'
    ],
    heroEyebrow: 'Para Reforço Escolar, Matemática, Redação, Ciências e Preparatórios',
    heroTitlePrefix: 'Mostre resultados reais aos pais com a ',
    heroTitleGradient: 'plataforma de reforço escolar',
    heroTitleSuffix: ' mais completa.',
    heroSubtitle:
      'Fidelize famílias mostrando organização impecável: registre cada conteúdo revisado, aplique listas de exercícios online, acompanhe a evolução das notas por cores e envie relatórios em PDF ou Word com um clique.',
    heroImage: '/prints/aluno_atividades.png',
    heroImageAlt: 'Acompanhamento de atividades, simulados e notas de reforço escolar no Aura',
    painTitle: 'Os pais valorizam — e renovam — quando enxergam a evolução do filho com clareza',
    painSubtitle:
      'Transforme seu acompanhamento pedagógico em um diferencial competitivo frente a aulas avulsas informais.',
    comparisons: [
      {
        pain: 'Pais perguntando no fim do mês o que foi trabalhado e se o filho faltou.',
        solution: 'Relatório em PDF ou Word gerado na hora com todas as aulas, presenças, resumos e notas do período.'
      },
      {
        pain: 'Listas de exercícios em papel que o aluno esquece de entregar ou perde.',
        solution: 'Atividades e simulados online respondidos direto no navegador pelo Portal do Aluno.'
      },
      {
        pain: 'Atender pequenos grupos de reforço sem conseguir separar a nota de cada estudante.',
        solution: 'Sistema de Turmas que compartilha o horário e resumo da aula, mas calcula a média individual de cada aluno.'
      },
      {
        pain: 'Misturar pagamentos mensais fixos com aulas avulsas de véspera de prova.',
        solution: 'Financeiro com controle de mensalidades recorrentes + botão rápido de Lançamento Manual para aulas extras.'
      }
    ],
    highlights: [
      {
        badge: 'Relatórios para os Pais',
        title: 'Exporte o boletim de acompanhamento em PDF ou Word em segundos',
        description:
          'Escolha o intervalo de datas (mensal, bimestral ou anual), marque o que deseja exibir (Aulas, Atividades, Mensalidades, Fichas) e gere um documento pronto para enviar no WhatsApp dos responsáveis.',
        bullets: [
          'Inclui foto do estudante, indicadores de presença e média geral colorida',
          'Pré-visualização interativa antes de baixar em PDF ou Word (.doc)',
          'Histórico salvo por série/nível quando o aluno avança de ano escolar'
        ],
        image: '/prints/dashboard.png',
        imageAlt: 'Dashboard do professor de reforço escolar com alertas do dia e indicadores no Aura'
      },
      {
        badge: 'Listas & Simulados',
        title: 'Crie bancos de questões por disciplina e série escolar',
        description:
          'Monte modelos reutilizáveis de exercícios de Matemática, Gramática, Ciências ou Redação e atribua para um aluno individual ou para uma turma inteira.',
        bullets: [
          'Questões objetivas com gabarito automático e questões abertas para resolução',
          'Visualização clara de notas com código de cores (vermelho, amarelo e verde)',
          'Opção de imprimir a prova em PDF/Word para aplicação presencial'
        ],
        image: '/prints/atividades.png',
        imageAlt: 'Banco de modelos de listas de exercícios e provas no sistema Aura'
      }
    ],
    faqs: [
      {
        question: 'Posso cadastrar alunos de várias séries e matérias diferentes (ex.: 6º ano ao Ensino Médio)?',
        answer:
          'Sim! Você estrutura disciplinas (Matemática, Física, Redação, Reforço Fundamental II, etc.) e define os anos/níveis livremente. Quando o aluno passa de ano, basta atualizar o nível dele e o histórico do ano anterior fica preservado.'
      },
      {
        question: 'Como funcionam as aulas avulsas de revisão para prova no financeiro?',
        answer:
          'Além do quadro automático de mensalidades para alunos fixos, a aba Financeiro possui o botão de Lançamento Manual, onde você registra aulas avulsas ou pacotes intensivos com valor, data e descrição.'
      },
      {
        question: 'Os pais também conseguem acompanhar pelo link do Portal do Aluno?',
        answer:
          'Sim. Você pode compartilhar o link público do Portal do Aluno tanto com o estudante quanto com os responsáveis para que visualizem horários, presença, status de mensalidade, notas e fichas de estudo.'
      }
    ]
  },
  {
    slug: 'controle-de-aulas-e-mensalidades-professor-particular',
    shortLabel: 'Mensalidades & Agenda',
    navTitle: 'Controle de Aulas e Mensalidades para Professor Particular',
    cardSummary:
      'A evolução definitiva da planilha para professor particular: controle financeiro, mensalidades pagas e atrasadas, aulas avulsas e agenda semanal.',
    accentColor: '#D97706',
    metaTitle:
      'Controle de Aulas e Mensalidades para Professor Particular | Melhor que Planilha — Aura',
    metaDescription:
      'Substitua a planilha de professor particular por um sistema completo: controle de mensalidades pagas e pendentes, receitas de aulas avulsas, agenda semanal recorrente, frequência e gráficos financeiros.',
    keywords: [
      'planilha para professor particular',
      'controle de mensalidades professor particular',
      'controle de aulas particulares',
      'aplicativo para professor particular controlar pagamentos',
      'gestão financeira professor autônomo',
      'agenda e financeiro professor particular'
    ],
    heroEyebrow: 'Gestão Financeira e Agenda Integrada para Educadores Autônomos',
    heroTitlePrefix: 'A evolução definitiva da ',
    heroTitleGradient: 'planilha para professor particular',
    heroTitleSuffix: '.',
    heroSubtitle:
      'Pare de perder horas atualizando abas de Excel que quebram no celular. Tenha visão instantânea de quem pagou, quem está pendente, quantas aulas você deu no mês e quanto está faturando por matéria.',
    heroImage: '/prints/financeiro.png',
    heroImageAlt: 'Painel de controle financeiro e mensalidades para professor particular no Aura',
    painTitle: 'Por que trocar a planilha de Excel pelo Aura?',
    painSubtitle:
      'Uma planilha anota números isolados; o Aura conecta sua agenda, seus alunos e seu caixa automaticamente.',
    comparisons: [
      {
        pain: 'Planilhas ruins de editar no celular entre uma aula e outra.',
        solution: 'Interface 100% responsiva para dar baixa em aulas e mensalidades com um toque no smartphone.'
      },
      {
        pain: 'Esquecer de cobrar mensalidades vencidas por falta de aviso.',
        solution: 'Dashboard com alertas automáticos de pagamentos pendentes e aniversariantes do dia.'
      },
      {
        pain: 'Recriar manualmente todas as datas de aula todo começo de mês.',
        solution: 'Grade semanal recorrente que gera a agenda automaticamente e respeita feriados e férias.'
      },
      {
        pain: 'Não saber sua carga horária real nem qual matéria traz mais retorno.',
        solution: 'Gráficos prontos de evolução de receita mensal/anual, horas trabalhadas e distribuição por disciplina.'
      }
    ],
    highlights: [
      {
        badge: 'Caixa & Mensalidades',
        title: 'Previsibilidade financeira mês a mês sem fórmulas quebradas',
        description:
          'Acompanhe o faturamento mensal, anual e total acumulado no topo da tela. Dê baixa nas mensalidades dos alunos ativos em um clique e registre receitas extras sempre que precisar.',
        bullets: [
          'Quadro claro de status financeiro por aluno e histórico de meses anteriores',
          'Lançamentos manuais para aulas avulsas, materiais vendidos ou mentorias',
          'Gráficos visuais de receita por matéria e crescimento ao longo do ano'
        ],
        image: '/prints/estatisticas.png',
        imageAlt: 'Estatísticas de produtividade, carga horária e receitas do professor no Aura'
      },
      {
        badge: 'Rotina Automatizada',
        title: 'Agenda recorrente conectada à presença do aluno',
        description:
          'Cadastre os horários fixos dos alunos ou turmas e deixe o sistema montar sua semana. Ao encerrar o dia, marque presença ou falta e mantenha o prontuário sempre exato.',
        bullets: [
          'Bloqueio inteligente de férias e feriados para não gerar aulas indevidas',
          'Avisos de aulas passadas pendentes de registro no painel inicial',
          'Backup completo dos seus dados para total segurança e tranquilidade'
        ],
        image: '/prints/agenda.png',
        imageAlt: 'Agenda semanal de aulas particulares com controle de presença no Aura'
      }
    ],
    faqs: [
      {
        question: 'Quanto custa sair da planilha para usar o Aura?',
        answer:
          'Você começa com 14 dias de teste 100% grátis e sem cartão de crédito. Depois, o investimento é de apenas R$ 29,90/mês no plano mensal ou R$ 299/ano no plano anual (equivalente a R$ 24,90/mês — menos que o valor de meia hora-aula para organizar todo o seu negócio).'
      },
      {
        question: 'Existe limite de alunos, turmas ou lançamentos financeiros?',
        answer:
          'Não! Tanto no teste grátis quanto nos planos Aura Pro Mensal e Anual, você pode cadastrar alunos, turmas, aulas, atividades e lançamentos financeiros ilimitados.'
      },
      {
        question: 'Meus dados ficam salvos na nuvem se eu trocar de computador ou celular?',
        answer:
          'Sim. Tudo fica sincronizado em tempo real com segurança na nuvem: basta entrar com seu e-mail e senha de qualquer dispositivo, além de contar com opção de exportação de backup nas configurações.'
      }
    ]
  },
  {
    slug: 'gestao-de-turmas-e-portal-do-aluno',
    shortLabel: 'Turmas & Portal do Aluno',
    navTitle: 'Gestão de Turmas, Chamada e Portal do Aluno',
    cardSummary:
      'Crie turmas com lista de chamada rápida, aplique provas online e ofereça um Portal do Aluno moderno (claro/escuro) com acesso direto por link.',
    accentColor: '#0891B2',
    metaTitle:
      'Gestão de Turmas e Portal do Aluno para Professores Autônomos | Chamada e Provas — Aura',
    metaDescription:
      'Ofereça experiência de grande escola sendo professor autônomo: sistema com gestão de turmas, lista de chamada rápida, provas online, chat e Portal do Aluno exclusivo sem senha.',
    keywords: [
      'portal do aluno para professor particular',
      'gestão de turmas aulas particulares',
      'lista de chamada online professor',
      'provas online para alunos particulares',
      'plataforma pedagógica professor autônomo',
      'sistema com área do aluno professor particular'
    ],
    heroEyebrow: 'Experiência Premium para Alunos Individuais e Pequenas Turmas',
    heroTitlePrefix: 'Encante seus estudantes com ',
    heroTitleGradient: 'Gestão de Turmas e Portal do Aluno',
    heroTitleSuffix: ' exclusivos.',
    heroSubtitle:
      'Ofereça a estrutura tecnológica das melhores instituições com a leveza de quem trabalha por conta própria: chamada inteligente por turma, avaliações interativas, chat próprio e um portal que seu aluno abre em 1 clique.',
    heroImage: '/prints/aluno_fichas.png',
    heroImageAlt: 'Portal Público do Aluno com fichas de estudo, notas e atividades no Aura',
    painTitle: 'Tecnologia que eleva o valor percebido da sua hora-aula',
    painSubtitle:
      'Quando o aluno tem um portal organizado com a identidade da sua aula, sua retenção aumenta e suas indicações multiplicam.',
    comparisons: [
      {
        pain: 'Alunos esquecendo login e senha de plataformas EAD complexas.',
        solution: 'Link exclusivo do Portal do Aluno: acesso instantâneo no celular ou PC sem burocracia.'
      },
      {
        pain: 'Lançar a mesma aula e horário repetidamente para 5 alunos da mesma turma.',
        solution: 'Página da Turma que replica horários e anotações automaticamente e traz lista de chamada integrada.'
      },
      {
        pain: 'Média da turma misturada com notas de outras matérias do estudante.',
        solution: 'Cálculo inteligente de média da turma baseado exclusivamente nas atividades vinculadas àquela turma.'
      },
      {
        pain: 'Conversas de dúvidas misturadas com mensagens pessoais no WhatsApp.',
        solution: 'Chat pedagógico individual integrado dentro do painel do professor e do Portal do Aluno.'
      }
    ],
    highlights: [
      {
        badge: 'Turmas & Lista de Chamada',
        title: 'Gerencie grupos com a mesma facilidade de uma aula individual',
        description:
          'Monte suas turmas adicionando alunos já cadastrados. Na agenda, a turma aparece em uma única pílula limpa; ao abrir a aula, todos vêm marcados como presentes por padrão e você só desmarca quem faltou.',
        bullets: [
          'Horários e observações da aula replicados automaticamente para o perfil de cada aluno',
          'Atividades vinculadas à turma geram entregas e notas individuais por estudante',
          'Filtro mensal de aulas e lista de chamada editável a qualquer momento'
        ],
        image: '/prints/alunos.png',
        imageAlt: 'Gestão de alunos e turmas com indicadores visuais de presença e média no Aura'
      },
      {
        badge: 'Portal do Aluno Personalizável',
        title: 'Um ambiente exclusivo para cada estudante acompanhar sua jornada',
        description:
          'No Portal do Aluno, o estudante consulta horários, presença, mensalidades, fichas liberadas, provas online, certificados, histórico de níveis e conversa com você pelo chat — escolhendo tema Claro ou Escuro e estilo Clássico ou Square.',
        bullets: [
          'Círculos grandes de nota com cores intuitivas de desempenho',
          'Barra de navegação responsiva adaptada para celular, tablet e computador',
          'Personalização de cores e estilos pelo próprio aluno na aba de opções'
        ],
        image: '/prints/aluno_mensagens.png',
        imageAlt: 'Chat integrado entre professor e estudante dentro do Portal do Aluno Aura'
      }
    ],
    faqs: [
      {
        question: 'Como funciona a lista de chamada nas aulas de turma?',
        answer:
          'Ao criar ou editar qualquer aula agendada de uma turma, o Aura exibe a lista completa de integrantes com todos marcados como presentes por padrão — basta desmarcar quem faltou e salvar. A presença individual de cada aluno é atualizada na hora.'
      },
      {
        question: 'Se eu lançar uma prova ou atividade na turma, todos ficam com a mesma nota?',
        answer:
          'Não! O Aura replica a atividade individualmente para cada membro da turma para que cada aluno responda pelo seu próprio Portal e receba sua nota individual, calculando também a média específica dele naquela turma.'
      },
      {
        question: 'O Portal do Aluno funciona bem no celular dos estudantes?',
        answer:
          'Sim. O Portal do Aluno é 100% mobile-first, com navegação rápida por ícones no celular, suporte a modo Claro/Escuro, visualização limpa de notas, resolução de quizzes online e chat sem travamentos.'
      }
    ]
  }
];

export function getNicheBySlug(slug?: string): NicheSeoPageData | undefined {
  if (!slug) return undefined;
  return NICHE_SEO_PAGES.find(item => item.slug === slug);
}
