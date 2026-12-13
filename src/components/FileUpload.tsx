import { createEffect, createSignal, Show } from 'solid-js';
import { useStructureLoader } from '../hooks/useStructureLoader';
import { useAppStore } from '../store';
import styles from './FileUpload.module.css';

interface FileUploadProps {
  /** Compact layout for embedding inside the library browser */
  compact?: boolean;
}

export function FileUpload(props: FileUploadProps) {
  const [accession, setAccession] = createSignal('');
  const [dragOver, setDragOver] = createSignal(false);
  const [loadedName, setLoadedName] = createSignal<string | null>(null);
  let fileInput: HTMLInputElement | undefined;

  const { loadFromFile, fetchAndLoad } = useStructureLoader();
  const [state] = useAppStore();

  const atomCount = () => state.data?.atoms.length ?? 0;

  createEffect(
    () => (state.structureVersion > 0 ? state.loadedLibraryId : null),
    (id) => {
      if (id) setLoadedName(id);
    },
  );

  const handleFile = async (file: File) => {
    setLoadedName(file.name);
    await loadFromFile(file);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files[0];
    if (file) void handleFile(file);
  };

  const handleFetch = async () => {
    setLoadedName(accession().toUpperCase());
    await fetchAndLoad(accession());
  };

  return (
    <div class={[styles.wrapper, { [styles.compact!]: !!props.compact }]}>
      <div
        class={[styles.dropzone, { [styles.dragOver!]: dragOver() }]}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <p>Drop a PDB or mmCIF file here</p>
        <button type="button" class={styles.fileLabel} onClick={() => fileInput?.click()}>
          Browse files
        </button>
        <input
          ref={(el) => (fileInput = el)}
          type="file"
          accept=".pdb,.ent,.cif,.mmcif"
          class={styles.fileInput}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (file) void handleFile(file);
            e.currentTarget.value = '';
          }}
        />
      </div>

      <div class={styles.fetchRow}>
        <input
          type="text"
          placeholder="RCSB ID (e.g. 1CRN)"
          value={accession()}
          maxlength={4}
          onInput={(e) => {
            const next = e.currentTarget.value.toUpperCase();
            e.currentTarget.value = next;
            setAccession(next);
          }}
          class={styles.accessionInput}
        />
        <button
          type="button"
          onClick={() => void handleFetch()}
          disabled={state.loading || accession().length !== 4}
        >
          Fetch
        </button>
      </div>

      <Show when={!props.compact && state.loading}>
        <p class={styles.status}>Processing structure…</p>
      </Show>
      <Show when={!props.compact && !state.loading && loadedName() && atomCount() > 0}>
        <p class={styles.status}>
          Loaded {loadedName()} ({atomCount().toLocaleString()} atoms)
        </p>
      </Show>
      <Show when={!props.compact && state.error}>
        <p class={styles.error} role="alert">
          {state.error}
        </p>
      </Show>
    </div>
  );
}
