import { Show } from 'solid-js';
import { useAppStore } from '../store';
import styles from './SearchBar.module.css';

interface SearchBarProps {
  onFetchAccession?: (accession: string) => void;
  showRcsbFallback?: boolean;
  fallbackAccession?: string;
}

export function SearchBar(props: SearchBarProps) {
  const [state, actions] = useAppStore();

  return (
    <div class={styles.wrapper}>
      {/* The query is committed to the store on every keystroke, so the value binding never
          overwrites uncommitted text. */}
      <input
        type="search"
        placeholder="Search the library by name or tag…"
        value={state.searchQuery}
        onInput={(e) => actions.setSearchQuery(e.currentTarget.value)}
        class={styles.input}
        aria-label="Search structures"
      />
      <Show when={props.showRcsbFallback && props.fallbackAccession && props.onFetchAccession}>
        <button
          type="button"
          class={styles.fallbackBtn}
          disabled={state.loading}
          onClick={() => props.onFetchAccession?.(props.fallbackAccession ?? '')}
        >
          Fetch {props.fallbackAccession?.toUpperCase()} from RCSB
        </button>
      </Show>
    </div>
  );
}
