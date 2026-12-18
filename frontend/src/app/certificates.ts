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
  | 'oracle-java-explorer';

export interface Certificate {
  /** Stable key; titles, issuers and credential ids are shown as issued, in every language. */
  id: CertificateId;
  title: string;
  issuer: string;
  /** Month of issue. */
  issued: [year: number, month: number];
  credentialId: string | null;
  /** Public verification page; null when the issuer offers none. */
  url: string | null;
  skills: string[];
  /**
   * Badge as the issuer renders it on its verification page: the base path of the images in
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
  'mcp-advanced-topics',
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
      'Certificates of Ayberk Arda: Anthropic Academy courses on the Claude API, Claude Code and the Model Context Protocol, plus Java and responsive web design.',
    verify: 'Verify',
    issued: 'Issued',
    credential: 'Credential ID',
    all: (n) => `All certificates (${n})`,
    home: 'Home',
    count: (n) => (n === 1 ? '1 certificate' : `${n} certificates`),
    badgeAlt: (title, issuer) => `${title} certificate badge, issued by ${issuer}`,
  },
  tr: {
    title: 'Sertifikalar',
    intro: 'Tamamlanan kurslar ve sınavlar, en yeniden eskiye. Varsa her biri, veren kurumun kendi doğrulama sayfasına bağlanır.',
    description:
      'Ayberk Arda’nın sertifikaları: Claude API, Claude Code ve Model Context Protocol üzerine Anthropic Academy kursları, ayrıca Java ve duyarlı web tasarımı.',
    verify: 'Doğrula',
    issued: 'Veriliş',
    credential: 'Kimlik no',
    all: (n) => `Tüm sertifikalar (${n})`,
    home: 'Ana sayfa',
    count: (n) => `${n} sertifika`,
    badgeAlt: (title, issuer) => `${issuer} tarafından verilen ${title} sertifika rozeti`,
  },
  fr: {
    title: 'Certifications',
    intro: 'Cours et évaluations terminés, du plus récent au plus ancien. Chacun renvoie à la page de vérification de l’organisme quand elle existe.',
    description:
      'Certifications d’Ayberk Arda : cours de l’Anthropic Academy sur l’API Claude, Claude Code et le Model Context Protocol, ainsi que Java et le responsive web design.',
    verify: 'Vérifier',
    issued: 'Obtenue',
    credential: 'Identifiant',
    all: (n) => `Toutes les certifications (${n})`,
    home: 'Accueil',
    count: (n) => (n === 1 ? '1 certification' : `${n} certifications`),
    badgeAlt: (title, issuer) => `Badge de la certification ${title}, délivrée par ${issuer}`,
  },
  de: {
    title: 'Zertifikate',
    intro: 'Abgeschlossene Kurse und Prüfungen, die neuesten zuerst. Wo es eine gibt, führt jedes zur Prüfseite des Ausstellers.',
    description:
      'Zertifikate von Ayberk Arda: Kurse der Anthropic Academy zur Claude API, zu Claude Code und zum Model Context Protocol sowie Java und Responsive Webdesign.',
    verify: 'Prüfen',
    issued: 'Ausgestellt',
    credential: 'Zertifikats-ID',
    all: (n) => `Alle Zertifikate (${n})`,
    home: 'Startseite',
    count: (n) => (n === 1 ? '1 Zertifikat' : `${n} Zertifikate`),
    badgeAlt: (title, issuer) => `Abzeichen des Zertifikats „${title}“, ausgestellt von ${issuer}`,
  },
};
