import { createSignal, Show } from 'solid-js';
import { useStructureLoader } from '../hooks/useStructureLoader';
import { useAppStore } from '../store';
import styles from './OwnStructurePanel.module.css';

/** Prominent entry point for loading a structure by RCSB ID or file upload */
export function OwnStructurePanel() {
  const [accession, setAccession] = createSignal('');
  const [dragOver, setDragOver] = createSignal(false);
  let fileInput: HTMLInputElement | undefined;

  const { loadFromFile, fetchAndLoad } = useStructureLoader();
  const [state] = useAppStore();

  const canFetch = () => accession().length === 4 && !state.loading;

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files[0];
    if (file) void loadFromFile(file);
  };

  const handleFetch = () => {
    void fetchAndLoad(accession());
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && canFetch()) {
      handleFetch();
    }
  };

  return (
    <section class={styles.panel} aria-label="Load your own structure">
      <h3 class={styles.heading}>Have your own structure?</h3>
      <p class={styles.hint}>Enter a 4-character RCSB accession code to fetch it directly.</p>

      <div class={styles.rcsbRow}>
        <label class={styles.rcsbLabel} for="rcsb-accession">
          RCSB ID
        </label>
        <input
          id="rcsb-accession"
          type="text"
          placeholder="e.g. 1CRN"
          value={accession()}
          maxlength={4}
          onInput={(e) => {
            // Transforming input: write the result back to the element as well, because an
            // unchanged signal would not revert the DOM.
            const next = e.currentTarget.value.toUpperCase();
            e.currentTarget.value = next;
            setAccession(next);
          }}
          onKeyDown={handleKeyDown}
          class={styles.rcsbInput}
          autocomplete="off"
          spellcheck="false"
        />
        <button
          type="button"
          class={styles.loadBtn}
          onClick={handleFetch}
          disabled={!canFetch()}
        >
          Load structure
        </button>
      </div>

      <div class={styles.divider}>
        <span>or upload a file</span>
      </div>

      <div
        class={[styles.dropzone, { [styles.dragOver!]: dragOver() }]}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <p class={styles.dropText}>Drop a PDB or mmCIF file here</p>
        <button type="button" class={styles.browseBtn} onClick={() => fileInput?.click()}>
          Browse files
        </button>
        <input
          ref={(el) => (fileInput = el)}
          type="file"
          accept=".pdb,.ent,.cif,.mmcif"
          class={styles.fileInput}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (file) void loadFromFile(file);
            e.currentTarget.value = '';
          }}
        />
      </div>

      <Show when={state.error}>
        {(error) => (
          <p class={styles.error} role="alert">
            {error()}
          </p>
        )}
      </Show>
    </section>
  );
}
