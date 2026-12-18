import type { Lang } from './i18n';

export type CertificateId =
  | 'claude-on-google-cloud'
  | 'ai-fluency-for-builders'
  | 'claude-code-in-action'
  | 'mcp-advanced-topics'
  | 'mcp-introduction'
  | 'responsive-web-design'
  | 'introduction-to-evals'
  | 'tool-use-messages-api'
  | 'building-with-the-api'
  | 'oracle-java-explorer'
  | 'oracle-java-foundations'
  | 'oci-architect-associate'
  | 'agentic-ai-foundations'
  | 'oci-ai-foundations'
  | 'oci-ai-database-foundations'
  | 'oci-foundations'
  | 'ibm-web-development-fundamentals'
  | 'ibm-ai-agents'
  | 'ibm-ai-literacy'
  | 'foundational-csharp'
  | 'oracle-codex-foundations'
  | 'oracle-cloud-tech-jumpstart'
  | 'elements-of-ai';

export interface Certificate {
  /** Stable key; titles, issuers and credential ids are shown as issued, in every language. */
  id: CertificateId;
  title: string;
  issuer: string;
  /** Month of issue. */
  issued: [year: number, month: number];
  /** Month the certification expires, for certifications that do. */
  expires?: [year: number, month: number];
  credentialId: string | null;
  /** Public verification page; null when the issuer offers none. */
  url: string | null;
  skills: string[];
  /**
   * Badge as the issuer renders it (its verification page, or the badge image the holder
   * attached to the certification): the base path of the images in
   * public/ (`<badge>-320.webp` and `<badge>-640.webp`, made by scripts/optimize-images.mjs).
   * Null when the issuer publishes no badge image.
   */
  badge: string | null;
  /** Short description for certificates without a verification page. */
  note?: Record<Lang, string>;
}

const academy = (id: CertificateId, title: string, month: number, credentialId: string, skills: string[] = []): Certificate => ({
  id,
  title,
  issuer: 'Anthropic',
  issued: [2026, month],
  credentialId,
  url: `https://academy.claude.com/verify/${credentialId}`,
  skills,
  badge: `/certificates/${id}`,
});

/** In the order they were listed; `certificates` below sorts them newest first. */
const LIST: Certificate[] = [
  academy('claude-on-google-cloud', 'Claude Academy: Claude on Google Cloud', 12, 'd6d8eed8c53aeba5dfa0a9ea5f81a9c4'),
  academy('ai-fluency-for-builders', 'Claude Academy: AI Fluency for builders', 11, 'bdeea27aeb78c9d41c801366368e713c'),
  academy('claude-code-in-action', 'Claude Academy: Claude Code in action', 11, 'a32a77d1dbb08cbce592a2c47743319f'),
  academy(
    'mcp-advanced-topics',
    'Claude Academy: Model Context Protocol: Advanced topics',
    11,
    '76517d19a714b11189c538be04df715d',
    ['Model Context Protocol (MCP)'],
  ),
  academy(
    'mcp-introduction',
    'Claude Academy: Introduction to Model Context Protocol',
    11,
    '8cc53bcea7e983bffe560bedc449a5ad',
    ['Model Context Protocol (MCP)'],
  ),
  {
    id: 'responsive-web-design',
    title: 'Legacy Responsive Web Design V8',
    issuer: 'freeCodeCamp',
    issued: [2026, 11],
    credentialId: 'ayberkaarda-rwd',
    url: 'https://www.freecodecamp.org/certification/ayberkaarda/responsive-web-design',
    skills: ['HTML', 'HTML5', 'CSS'],
    badge: '/certificates/responsive-web-design',
  },
  academy('introduction-to-evals', 'Claude Academy: Introduction to evals', 11, 'a500f06f90ced60e13a6d6367729a555'),
  academy('tool-use-messages-api', 'Claude Academy: Tool use with the Messages API', 11, '2f60f0d18272733f1247adf1cf5f2ede'),
  academy('building-with-the-api', 'Claude Academy: Building with the Claude API', 11, '64446ace084cf8ad43afdc569d93ac1c'),
  {
    id: 'oracle-java-explorer',
    title: 'Oracle Java Explorer',
    issuer: 'Oracle',
    issued: [2026, 11],
    credentialId: null,
    url: null,
    skills: ['Java'],
    badge: '/certificates/oracle-java-explorer',
    note: {
      en: 'Foundational Java: writing and running programs, text and numbers, classes and objects. Learning path and assessment completed.',
      tr: 'Temel Java: program yazma ve çalıştırma, metin ve sayılar, sınıflar ve nesneler. Öğrenme yolu ve değerlendirme tamamlandı.',
      fr: 'Bases de Java : écrire et exécuter des programmes, texte et nombres, classes et objets. Parcours d’apprentissage et évaluation terminés.',
      de: 'Java-Grundlagen: Programme schreiben und ausführen, Text und Zahlen, Klassen und Objekte. Lernpfad und Prüfung abgeschlossen.',
    },
  },
  {
    id: 'oracle-java-foundations',
    title: 'Oracle Java Foundations',
    issuer: 'Oracle',
    issued: [2026, 11],
    credentialId: null,
    url: null,
    skills: ['Java', 'OOP'],
    badge: '/certificates/oracle-java-foundations',
    note: {
      en: 'Core Java language concepts and object-oriented programming. Learning path and assessment completed.',
      tr: 'Java dilinin temel kavramları ve nesne yönelimli programlama. Öğrenme yolu ve değerlendirme tamamlandı.',
      fr: 'Concepts fondamentaux du langage Java et programmation orientée objet. Parcours d’apprentissage et évaluation terminés.',
      de: 'Grundlegende Konzepte der Sprache Java und objektorientierte Programmierung. Lernpfad und Prüfung abgeschlossen.',
    },
  },
  {
    id: 'oci-architect-associate',
    title: 'Oracle Cloud Infrastructure Certified Architect Associate',
    issuer: 'Oracle',
    issued: [2026, 11],
    expires: [2028, 11],
    credentialId: '333463942OCI26CAA',
    url: 'https://catalog-education.oracle.com/ords/certview/sharebadge?id=4B9D9AAAA354A1ADA1C321C19D62F43070D35FB193A4768E9CC2D21BAD6F05C0',
    skills: ['Oracle Cloud Infrastructure', 'Cloud Computing'],
    badge: '/certificates/oci-architect-associate',
  },
  {
    id: 'agentic-ai-foundations',
    title: 'Agentic AI Certified Foundations Associate',
    issuer: 'Oracle',
    issued: [2026, 11],
    expires: [2028, 11],
    credentialId: '333463942AAI26OFA',
    url: 'https://catalog-education.oracle.com/ords/certview/sharebadge?id=34EEB98DE03DCEB3070F485624F8CB65935B96D87EFF8BD868AE5E0F1DD5B2E1',
    skills: ['AI Agents', 'Generative AI'],
    badge: '/certificates/agentic-ai-foundations',
  },
  {
    id: 'oci-ai-foundations',
    title: 'Oracle Cloud Infrastructure Certified AI Foundations Associate',
    issuer: 'Oracle',
    issued: [2026, 11],
    expires: [2028, 11],
    credentialId: '333463942OCI26AICFA',
    url: 'https://catalog-education.oracle.com/ords/certview/sharebadge?id=2F19EC5F10A9D1BB29E0CC77EB816E3A12D224102ADD9E4B04983F90B4D66AF9',
    skills: ['Generative AI', 'Oracle Cloud Infrastructure'],
    badge: '/certificates/oci-ai-foundations',
  },
  {
    id: 'oci-ai-database-foundations',
    title: 'Oracle AI Database Certified Foundations Associate',
    issuer: 'Oracle',
    issued: [2026, 11],
    expires: [2028, 11],
    credentialId: '333463942OCI26DCFA',
    url: 'https://catalog-education.oracle.com/ords/certview/sharebadge?id=FF19C46527D06892B3FF1F4A8DE01BAAC36C16D7E1649E0D16AD485F5C6A7B84',
    skills: ['Oracle Database', 'Database Administration'],
    badge: '/certificates/oci-ai-database-foundations',
  },
  {
    id: 'oci-foundations',
    title: 'Oracle Cloud Infrastructure Certified Foundations Associate',
    issuer: 'Oracle',
    issued: [2026, 11],
    expires: [2028, 11],
    credentialId: '333463942OCI26FNDCFA',
    url: 'https://catalog-education.oracle.com/ords/certview/sharebadge?id=E42DABE1CFD0227052ACE942ED8CEDF25C4A30B9C4E4C8DA3FF6229CE801E337',
    skills: ['Oracle Cloud Infrastructure', 'Cloud Computing'],
    badge: '/certificates/oci-foundations',
  },
  {
    id: 'ibm-web-development-fundamentals',
    title: 'Web Development Fundamentals',
    issuer: 'IBM',
    issued: [2026, 11],
    credentialId: 'eb628b03-80ff-45af-82b7-77a4780c9c82',
    url: 'https://www.credly.com/badges/eb628b03-80ff-45af-82b7-77a4780c9c82',
    skills: ['Web Development', 'HTML', 'CSS', 'JavaScript'],
    badge: '/certificates/ibm-web-development-fundamentals',
  },
  {
    id: 'ibm-ai-agents',
    title: 'Unleashing the Power of AI Agents',
    issuer: 'IBM',
    issued: [2026, 11],
    credentialId: 'ALM-COURSE_3825456',
    url: 'https://skills.yourlearning.ibm.com/certificate/ALM-COURSE_3825456',
    skills: ['AI', 'AI Agents'],
    badge: '/certificates/ibm-ai-agents',
  },
  {
    id: 'ibm-ai-literacy',
    title: 'AI Literacy',
    issuer: 'IBM',
    issued: [2026, 11],
    credentialId: '58ca1c7d-15c9-4b8f-ad2f-88cbf4942f1e',
    url: 'https://www.credly.com/badges/58ca1c7d-15c9-4b8f-ad2f-88cbf4942f1e',
    skills: ['AI', 'AI Ethics'],
    badge: '/certificates/ibm-ai-literacy',
  },
  {
    id: 'foundational-csharp',
    title: 'Foundational C# with Microsoft',
    issuer: 'freeCodeCamp',
    issued: [2026, 11],
    credentialId: 'ayberkaarda-fcswm',
    url: 'https://www.freecodecamp.org/certification/ayberkaarda/foundational-c-sharp-with-microsoft',
    skills: ['C#', '.NET'],
    badge: '/certificates/foundational-csharp',
  },
  {
    id: 'oracle-codex-foundations',
    title: 'Codex Foundations',
    issuer: 'Oracle',
    issued: [2026, 11],
    credentialId: null,
    url: null,
    skills: ['AI', 'Machine Learning'],
    badge: '/certificates/oracle-codex-foundations',
    note: {
      en: 'Foundational understanding of Codex, its core concepts and applications.',
      tr: 'Codex’in temel kavramları ve uygulama alanları üzerine temel bilgi.',
      fr: 'Compréhension de base de Codex, de ses concepts et de ses applications.',
      de: 'Grundlegendes Verständnis von Codex, seinen Konzepten und Anwendungen.',
    },
  },
  {
    id: 'oracle-cloud-tech-jumpstart',
    title: 'Cloud Tech Jumpstart: Training and Assessment',
    issuer: 'Oracle',
    issued: [2026, 11],
    credentialId: null,
    url: null,
    skills: ['Cloud Computing', 'Oracle Cloud'],
    badge: '/certificates/oracle-cloud-tech-jumpstart',
    note: {
      en: 'Foundational knowledge of cloud technologies and infrastructure. Training and assessment completed.',
      tr: 'Bulut teknolojileri ve altyapısı üzerine temel bilgi. Eğitim ve değerlendirme tamamlandı.',
      fr: 'Connaissances de base des technologies et de l’infrastructure cloud. Formation et évaluation terminées.',
      de: 'Grundlagenwissen zu Cloud-Technologien und -Infrastruktur. Schulung und Prüfung abgeschlossen.',
    },
  },
  {
    id: 'elements-of-ai',
    title: 'Introduction to AI (Elements of AI)',
    issuer: 'University of Helsinki',
    issued: [2026, 11],
    credentialId: 'uz6t37fjn68',
    url: 'https://certificates.mooc.fi/validate/uz6t37fjn68',
    skills: ['AI', 'Machine Learning'],
    badge: '/certificates/elements-of-ai',
  },
];

const monthKey = (c: Certificate) => c.issued[0] * 12 + c.issued[1];

/** Newest first; certificates from the same month keep their listed order. */
export const certificates: readonly Certificate[] = [...LIST].sort((a, b) => monthKey(b) - monthKey(a));

/** Badge widths written by scripts/optimize-images.mjs; every badge has both. */
export const BADGE_WIDTHS = [320, 640] as const;

/** Intrinsic size of the badge images (the issuer's 1650 x 1125 card), reserved before they load. */
export const BADGE_SIZE = { width: 640, height: 436 } as const;

export function badgeSrc(badge: string): string {
  return `${badge}-${BADGE_WIDTHS[BADGE_WIDTHS.length - 1]}.webp`;
}

export function badgeSrcset(badge: string): string {
  return BADGE_WIDTHS.map((w) => `${badge}-${w}.webp ${w}w`).join(', ');
}

/** Shown on the home page, in this order. */
export const HIGHLIGHT_IDS: readonly CertificateId[] = [
  'building-with-the-api',
  'claude-code-in-action',
  'oci-architect-associate',
  'oracle-java-explorer',
];

/** Ids without a certificate in the list are skipped rather than breaking the section. */
export const highlights: readonly Certificate[] = HIGHLIGHT_IDS.flatMap((id) => {
  const c = certificates.find((x) => x.id === id);
  return c ? [c] : [];
});

/** Issuers with their certificates, the issuer with the most first (ties keep newest-first order). */
export function byIssuer(list: readonly Certificate[]): { issuer: string; items: Certificate[] }[] {
  const groups = new Map<string, Certificate[]>();
  for (const c of list) groups.set(c.issuer, [...(groups.get(c.issuer) ?? []), c]);
  return [...groups].map(([issuer, items]) => ({ issuer, items })).sort((a, b) => b.items.length - a.items.length);
}

/** Page and section copy. */
export const CERT_TEXT: Record<
  Lang,
  {
    title: string;
    intro: string;
    description: string;
    verify: string;
    issued: string;
    credential: string;
    /** Label of the expiry month. */
    expires: string;
    all: (n: number) => string;
    home: string;
    count: (n: number) => string;
    /** Alt text of a badge image. */
    badgeAlt: (title: string, issuer: string) => string;
  }
> = {
  en: {
    title: 'Certificates',
    intro: 'Courses and assessments completed, newest first. Each one links to the issuer’s own verification page where there is one.',
    description:
      'Certificates of Ayberk Arda: Oracle Cloud Infrastructure and AI certifications, Anthropic Academy courses on the Claude API, Claude Code and MCP, IBM SkillsBuild, freeCodeCamp and Elements of AI.',
    verify: 'Verify',
    issued: 'Issued',
    credential: 'Credential ID',
    expires: 'Valid until',
    all: (n) => `All certificates (${n})`,
    home: 'Home',
    count: (n) => (n === 1 ? '1 certificate' : `${n} certificates`),
    badgeAlt: (title, issuer) => `${title} certificate badge, issued by ${issuer}`,
  },
  tr: {
    title: 'Sertifikalar',
    intro: 'Tamamlanan kurslar ve sınavlar, en yeniden eskiye. Varsa her biri, veren kurumun kendi doğrulama sayfasına bağlanır.',
    description:
      'Ayberk Arda’nın sertifikaları: Oracle Cloud Infrastructure ve yapay zekâ sertifikaları, Claude API, Claude Code ve MCP üzerine Anthropic Academy kursları, IBM SkillsBuild, freeCodeCamp ve Elements of AI.',
    verify: 'Doğrula',
    issued: 'Veriliş',
    credential: 'Kimlik no',
    expires: 'Geçerlilik',
    all: (n) => `Tüm sertifikalar (${n})`,
    home: 'Ana sayfa',
    count: (n) => `${n} sertifika`,
    badgeAlt: (title, issuer) => `${issuer} tarafından verilen ${title} sertifika rozeti`,
  },
  fr: {
    title: 'Certifications',
    intro: 'Cours et évaluations terminés, du plus récent au plus ancien. Chacun renvoie à la page de vérification de l’organisme quand elle existe.',
    description:
      'Certifications d’Ayberk Arda : certifications Oracle Cloud Infrastructure et IA, cours de l’Anthropic Academy sur l’API Claude, Claude Code et MCP, IBM SkillsBuild, freeCodeCamp et Elements of AI.',
    verify: 'Vérifier',
    issued: 'Obtenue',
    credential: 'Identifiant',
    expires: 'Valable jusqu’en',
    all: (n) => `Toutes les certifications (${n})`,
    home: 'Accueil',
    count: (n) => (n === 1 ? '1 certification' : `${n} certifications`),
    badgeAlt: (title, issuer) => `Badge de la certification ${title}, délivrée par ${issuer}`,
  },
  de: {
    title: 'Zertifikate',
    intro: 'Abgeschlossene Kurse und Prüfungen, die neuesten zuerst. Wo es eine gibt, führt jedes zur Prüfseite des Ausstellers.',
    description:
      'Zertifikate von Ayberk Arda: Oracle-Cloud-Infrastructure- und KI-Zertifizierungen, Kurse der Anthropic Academy zur Claude API, zu Claude Code und MCP, IBM SkillsBuild, freeCodeCamp und Elements of AI.',
    verify: 'Prüfen',
    issued: 'Ausgestellt',
    credential: 'Zertifikats-ID',
    expires: 'Gültig bis',
    all: (n) => `Alle Zertifikate (${n})`,
    home: 'Startseite',
    count: (n) => (n === 1 ? '1 Zertifikat' : `${n} Zertifikate`),
    badgeAlt: (title, issuer) => `Abzeichen des Zertifikats „${title}“, ausgestellt von ${issuer}`,
  },
};
