import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import type { Lang } from './i18n';
import { isoDay } from './project-dates';

/** One block of a details section, parsed by the admin export from its markdown-lite source. */
export type DetailBlock = { type: 'p'; text: string } | { type: 'ul'; items: string[] };

export interface DetailSection {
  /** '' for introductory text before the first heading. */
  heading: string;
  blocks: DetailBlock[];
}

export interface ProjectText {
  name: string;
  summary: string;
  description: string;
  highlights: string[];
  /** Optional; older exports have none, which behaves as []. */
  sections?: DetailSection[];
}

export interface Project {
  slug: string;
  featured: boolean;
  year: number | null;
  /** Day of the first commit (YYYY-MM-DD); missing or null when unknown. */
  startedOn?: string | null;
  /** Day of the latest commit (YYYY-MM-DD); missing or null when unknown. */
  updatedOn?: string | null;
  wip: boolean;
  image: string | null;
  /** Live deployment (https only); missing or null when there is none. */
  demoUrl?: string | null;
  /**
   * Animated recording, exported as /projects/demos/<name>.gif or .webp. The site shows
   * <name>.webp (animated) and <name>-poster.webp (first frame) next to it.
   */
  demo?: string | null;
  stack: string[];
  repoUrl: string;
  extraRepoUrls: string[];
  texts: Record<Lang, ProjectText>;
}

const DEMO_PATH = /^\/projects\/demos\/[a-z0-9-]+\.(gif|webp)$/;

/** Only absolute https URLs without user info are linked; anything else is dropped. */
function safeDemoUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

/** Malformed days are dropped; a pair in the wrong order is dropped as a whole. */
function commitDays(p: Project): Pick<Project, 'startedOn' | 'updatedOn'> {
  const startedOn = isoDay(p.startedOn);
  const updatedOn = isoDay(p.updatedOn);
  if (startedOn && updatedOn && updatedOn < startedOn) return { startedOn: null, updatedOn: null };
  return { startedOn, updatedOn };
}

/**
 * Reads data/projects.json, which the Laravel admin panel generates.
 * Only projects marked visible there are ever in that file.
 */
@Injectable({ providedIn: 'root' })
export class ProjectsService {
  private readonly http = inject(HttpClient);

  /** undefined while loading, [] if the file could not be read. */
  readonly projects = toSignal(
    this.http.get<{ projects: Project[] }>('data/projects.json').pipe(
      map((res): Project[] =>
        res.projects.map((p) => ({
          ...p,
          ...commitDays(p),
          image: p.image?.replace(/^\//, '') ?? null,
          demoUrl: safeDemoUrl(p.demoUrl),
          demo:
            typeof p.demo === 'string' && DEMO_PATH.test(p.demo) ? p.demo.replace(/^\//, '') : null,
        })),
      ),
      catchError(() => of([] as Project[])),
    ),
  );
}
