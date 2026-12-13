import { createMemo, For, Show } from 'solid-js';
import { LIBRARY_ENTRIES, STRUCTURE_CATEGORIES } from '../data/library';
import { useStructureLoader } from '../hooks/useStructureLoader';
import type { LibraryEntry } from '../parsers/types';
import { useAppStore } from '../store';
import { filterLibraryEntries, isRcsbAccessionFallback } from '../utils/libraryFilter';
import { OwnStructurePanel } from './OwnStructurePanel';
import { SearchBar } from './SearchBar';
import { StructureCard } from './StructureCard';
import styles from './LibraryBrowser.module.css';

/** Full-page library view — shown on first load and when browsing for a different structure */
export function LibraryBrowser() {
  const [state, actions] = useAppStore();
  const { fetchAndLoad } = useStructureLoader();

  const filtered = createMemo(() =>
    filterLibraryEntries(LIBRARY_ENTRIES, state.activeCategory, state.searchQuery),
  );

  const showRcsbFallback = createMemo(() =>
    isRcsbAccessionFallback(state.searchQuery, filtered().length),
  );

  const handleLoad = (entry: LibraryEntry) => {
    void fetchAndLoad(entry.accession, entry);
  };

  return (
    <section class={styles.browser} aria-label="Structure library">
      <div class={styles.content}>
        <OwnStructurePanel />

        <div class={styles.libraryDivider}>
          <span>or pick from the library</span>
        </div>

        <SearchBar
          showRcsbFallback={showRcsbFallback()}
          fallbackAccession={state.searchQuery.trim()}
          onFetchAccession={(accession) => void fetchAndLoad(accession)}
        />

        <div class={styles.categories} role="tablist" aria-label="Filter by category">
          <button
            type="button"
            role="tab"
            aria-selected={state.activeCategory === 'all' ? 'true' : 'false'}
            class={state.activeCategory === 'all' ? styles.pillActive : styles.pill}
            onClick={() => actions.setActiveCategory('all')}
          >
            All
          </button>
          <For each={STRUCTURE_CATEGORIES}>
            {(category) => (
              <button
                type="button"
                role="tab"
                aria-selected={state.activeCategory === category.id ? 'true' : 'false'}
                class={state.activeCategory === category.id ? styles.pillActive : styles.pill}
                onClick={() => actions.setActiveCategory(category.id)}
              >
                {category.label}
              </button>
            )}
          </For>
        </div>

        <Show
          when={filtered().length > 0}
          fallback={
            <Show when={!showRcsbFallback()}>
              <p class={styles.empty}>No structures match your search.</p>
            </Show>
          }
        >
          <div class={styles.grid}>
            <For each={filtered()}>
              {(entry) => <StructureCard entry={entry} onLoad={handleLoad} loading={state.loading} />}
            </For>
          </div>
        </Show>
      </div>
    </section>
  );
}
