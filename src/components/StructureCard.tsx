import { For, Show } from 'solid-js';
import { STRUCTURE_CATEGORIES } from '../data/library';
import { structureHasTour } from '../data/tours';
import type { LibraryEntry } from '../parsers/types';
import styles from './StructureCard.module.css';

interface StructureCardProps {
  entry: LibraryEntry;
  onLoad: (entry: LibraryEntry) => void;
  loading: boolean;
}

function categoryLabel(category: LibraryEntry['category']): string {
  return STRUCTURE_CATEGORIES.find((c) => c.id === category)?.label ?? category;
}

export function StructureCard(props: StructureCardProps) {
  return (
    <article class={styles.card}>
      <div class={styles.header}>
        <h3 class={styles.name}>{props.entry.name}</h3>
        <span class={styles.accession}>{props.entry.accession}</span>
      </div>
      <p class={styles.organism}>{props.entry.organism}</p>
      <div class={styles.meta}>
        <span class={styles.badge}>{categoryLabel(props.entry.category)}</span>
        <Show when={structureHasTour(props.entry.id)}>
          <span class={styles.tourBadge}>Guided tour</span>
        </Show>
        <span class={styles.atomCount}>{props.entry.atomCount.toLocaleString()} atoms</span>
      </div>
      <p class={styles.description}>{props.entry.description}</p>
      <div class={styles.tags}>
        <For each={props.entry.tags}>{(tag) => <span class={styles.tag}>{tag}</span>}</For>
      </div>
      <button
        type="button"
        class={styles.loadBtn}
        disabled={props.loading}
        onClick={() => props.onLoad(props.entry)}
      >
        Load
      </button>
    </article>
  );
}
