import { createMemo, For, Show } from 'solid-js';
import { getLibraryEntry } from '../data/library';
import { useStructureLoader } from '../hooks/useStructureLoader';
import { useAppStore } from '../store';
import styles from './AppHeader.module.css';

interface AppHeaderProps {
  mode: 'library' | 'viewer';
}

export function AppHeader(props: AppHeaderProps) {
  const [state, actions] = useAppStore();
  const { fetchAndLoad } = useStructureLoader();

  const loadedEntry = createMemo(() =>
    state.loadedLibraryId ? getLibraryEntry(state.loadedLibraryId) : undefined,
  );

  return (
    <header class={styles.header}>
      <div class={styles.brand}>
        <h1 class={styles.title}>Molecular Viewer</h1>
        <Show when={props.mode === 'library'}>
          <p class={styles.subtitle}>Choose a structure to explore</p>
        </Show>
        <Show when={props.mode === 'viewer' && loadedEntry()}>
          {(entry) => (
            <p class={styles.subtitle}>
              {entry().name}
              <span class={styles.accession}>{entry().accession}</span>
            </p>
          )}
        </Show>
        <Show when={props.mode === 'viewer' && !loadedEntry() && state.loadedLibraryId}>
          <p class={styles.subtitle}>
            <span class={styles.accession}>{state.loadedLibraryId}</span>
          </p>
        </Show>
      </div>

      <div class={styles.actions}>
        <Show when={props.mode === 'library' && state.data !== null}>
          <button
            type="button"
            class={styles.secondaryBtn}
            onClick={() => actions.setLibraryExpanded(false)}
          >
            Back to viewer
          </button>
        </Show>

        <Show when={props.mode === 'viewer'}>
          <Show when={state.recentlyViewed.length > 0}>
            <div class={styles.recentRow}>
              <For each={state.recentlyViewed}>
                {(id) => (
                  <button
                    type="button"
                    class={styles.recentBtn}
                    disabled={state.loading}
                    onClick={() => void fetchAndLoad(id, getLibraryEntry(id))}
                  >
                    {getLibraryEntry(id)?.name ?? id}
                  </button>
                )}
              </For>
            </div>
          </Show>
          <button
            type="button"
            class={styles.primaryBtn}
            onClick={() => actions.setLibraryExpanded(true)}
          >
            Browse library
          </button>
        </Show>
      </div>
    </header>
  );
}
