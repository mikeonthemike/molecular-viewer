import { For, Show } from 'solid-js';
import { useAppStore } from '../store';
import styles from './MeasureOverlay.module.css';

export function MeasureOverlay() {
  const [state, actions] = useAppStore();

  return (
    <Show when={state.measurements.length > 0}>
      <div class={styles.overlay}>
        <div class={styles.header}>
          <span>Measurements</span>
          <button type="button" onClick={() => actions.clearMeasurements()} class={styles.clearBtn}>
            Clear all
          </button>
        </div>
        <div class={styles.pills}>
          <For each={state.measurements}>
            {(m) => (
              <span class={styles.pill}>
                {m.atomA.name} ({m.atomA.residueName}
                {m.atomA.residueSeq}) — {m.atomB.name} ({m.atomB.residueName}
                {m.atomB.residueSeq}): {m.distance.toFixed(2)} Å
              </span>
            )}
          </For>
        </div>
      </div>
    </Show>
  );
}
