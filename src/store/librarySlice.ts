import type { StructureCategory } from '../parsers/types';
import type { SliceSetter } from './types';

const RECENTLY_VIEWED_KEY = 'mv-recently-viewed';
const MAX_RECENT = 5;

export type LibraryCategoryFilter = StructureCategory | 'all';

function loadRecentlyViewed(): string[] {
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string').slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function persistRecentlyViewed(ids: string[]): void {
  try {
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(ids));
  } catch {
    // localStorage may be unavailable
  }
}

export interface LibraryState {
  activeCategory: LibraryCategoryFilter;
  searchQuery: string;
  recentlyViewed: string[];
  libraryExpanded: boolean;
  loadedLibraryId: string | null;
}

export interface LibraryActions {
  setActiveCategory: (category: LibraryCategoryFilter) => void;
  setSearchQuery: (query: string) => void;
  setLibraryExpanded: (expanded: boolean) => void;
  addRecentlyViewed: (accession: string) => void;
  setLoadedLibraryId: (id: string | null) => void;
}

export const initialLibraryState = (): LibraryState => ({
  activeCategory: 'all',
  searchQuery: '',
  recentlyViewed: loadRecentlyViewed(),
  libraryExpanded: true,
  loadedLibraryId: null,
});

export function createLibraryActions(set: SliceSetter<LibraryState>): LibraryActions {
  return {
    setActiveCategory: (activeCategory) =>
      set((s) => {
        s.activeCategory = activeCategory;
      }),

    setSearchQuery: (searchQuery) =>
      set((s) => {
        s.searchQuery = searchQuery;
      }),

    setLibraryExpanded: (libraryExpanded) =>
      set((s) => {
        s.libraryExpanded = libraryExpanded;
      }),

    addRecentlyViewed: (accession) =>
      set((s) => {
        const id = accession.trim().toUpperCase();
        const next = [id, ...s.recentlyViewed.filter((r) => r !== id)].slice(0, MAX_RECENT);
        persistRecentlyViewed(next);
        s.recentlyViewed.splice(0, s.recentlyViewed.length, ...next);
      }),

    setLoadedLibraryId: (loadedLibraryId) =>
      set((s) => {
        s.loadedLibraryId = loadedLibraryId;
      }),
  };
}
