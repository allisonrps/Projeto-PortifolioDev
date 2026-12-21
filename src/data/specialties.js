import { FaCode, FaMobileAlt, FaCloud, FaDatabase } from 'react-icons/fa';

/**
 * The 4 technical specialties shown in the interactive desk scene.
 * `spot` = hotspot box (% of the scene image). Tuned to the painted art.
 */
export const specialties = [
  {
    id: 'web',
    icon: FaCode,
    spot: { x: 28.5, y: 39.5, w: 20, h: 38 },
    pt: {
      title: 'Desenvolvimento Web',
      tagline: 'Interfaces rápidas, responsivas e bonitas.',
      description:
        'Aplicações Single Page (SPAs) modernas e interativas, pensadas para performance, acessibilidade e experiência do usuário — do protótipo ao deploy.',
      points: [
        'SPAs com React e TypeScript',
        'Layouts 100% responsivos com Tailwind CSS',
        'Dashboards, painéis administrativos e sites institucionais',
        'Integração com APIs REST e autenticação JWT',
      ],
      tags: ['React', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'Vite'],
    },
    en: {
      title: 'Web Development',
      tagline: 'Fast, responsive and good-looking interfaces.',
      description:
        'Modern, interactive Single Page Applications built for performance, accessibility and great user experience — from prototype to deployment.',
      points: [
        'SPAs with React and TypeScript',
        'Fully responsive layouts with Tailwind CSS',
        'Dashboards, admin panels and institutional sites',
        'REST API integration and JWT authentication',
      ],
      tags: ['React', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'Vite'],
    },
  },
  {
    id: 'mobile',
    icon: FaMobileAlt,
    spot: { x: 53, y: 52.5, w: 7.5, h: 19 },
    pt: {
      title: 'Aplicações Mobile',
      tagline: 'Apps para iOS e Android, até sem internet.',
      description:
        'Aplicativos multiplataforma com React Native e Expo, com armazenamento local SQLite e sincronização — como o Band Link, publicado na Google Play.',
      points: [
        'Apps nativos multiplataforma (iOS e Android)',
        'Arquitetura offline-first com SQLite',
        'Publicação e manutenção na Google Play',
        'Navegação fluida e UI pensada para o toque',
      ],
      tags: ['React Native', 'Expo', 'SQLite', 'TypeScript', 'Google Play'],
    },
    en: {
      title: 'Mobile Applications',
      tagline: 'iOS and Android apps — even offline.',
      description:
        'Cross-platform apps with React Native and Expo, featuring local SQLite storage and sync — like Band Link, published on Google Play.',
      points: [
        'Native cross-platform apps (iOS and Android)',
        'Offline-first architecture with SQLite',
        'Google Play publishing and maintenance',
        'Smooth navigation and touch-first UI',
      ],
      tags: ['React Native', 'Expo', 'SQLite', 'TypeScript', 'Google Play'],
    },
  },
  {
    id: 'cloud',
    icon: FaCloud,
    spot: { x: 23, y: 13, w: 17, h: 27 },
    pt: {
      title: 'Arquitetura de Nuvem',
      tagline: 'Infraestrutura segura e escalável no Azure.',
      description:
        'Modelagem e governança de infraestruturas no ecossistema Microsoft Azure, migração de cargas de trabalho, serviços serverless e entrega contínua.',
      points: [
        'Azure App Service e Azure SQL Database em produção',
        'Migração de cargas de trabalho e serverless',
        'CI/CD com GitHub Actions e contêineres Docker',
        'Segurança, identidade e governança (AZ-900)',
      ],
      tags: ['Microsoft Azure', 'App Service', 'Azure SQL', 'Docker', 'GitHub Actions'],
    },
    en: {
      title: 'Cloud Architecture',
      tagline: 'Secure, scalable infrastructure on Azure.',
      description:
        'Modeling and governance of Microsoft Azure infrastructure, workload migration, serverless services and continuous delivery.',
      points: [
        'Azure App Service and Azure SQL Database in production',
        'Workload migration and serverless',
        'CI/CD with GitHub Actions and Docker containers',
        'Security, identity and governance (AZ-900)',
      ],
      tags: ['Microsoft Azure', 'App Service', 'Azure SQL', 'Docker', 'GitHub Actions'],
    },
  },
  {
    id: 'database',
    icon: FaDatabase,
    spot: { x: 63.3, y: 44.5, w: 14.5, h: 24.5 },
    pt: {
      title: 'Banco de Dados & APIs',
      tagline: 'Dados bem modelados e APIs robustas.',
      description:
        'Back-end com C# .NET Core e Node.js, com segurança integrada e persistência relacional e NoSQL, modelada para crescer sem perder desempenho.',
      points: [
        'APIs REST com ASP.NET Core e Node.js (Express)',
        'Modelagem relacional, consultas SQL e Entity Framework Core',
        'Bancos SQL e NoSQL em produção',
        'Autenticação JWT, LGPD e boas práticas de segurança',
      ],
      tags: ['C# .NET', 'Node.js', 'PostgreSQL', 'SQL Server', 'MongoDB', 'MySQL'],
    },
    en: {
      title: 'Databases & APIs',
      tagline: 'Well-modeled data and robust APIs.',
      description:
        'Back-end with C# .NET Core and Node.js, with built-in security and relational and NoSQL persistence, modeled to grow without losing performance.',
      points: [
        'REST APIs with ASP.NET Core and Node.js (Express)',
        'Relational modeling, SQL queries and Entity Framework Core',
        'SQL and NoSQL databases in production',
        'JWT authentication, data-protection law (LGPD) and security best practices',
      ],
      tags: ['C# .NET', 'Node.js', 'PostgreSQL', 'SQL Server', 'MongoDB', 'MySQL'],
    },
  },
];
