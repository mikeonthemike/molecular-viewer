import { createMemo, For, Show } from 'solid-js';
import { getToursForStructure } from '../data/tours';
import type { MoleculeViewer } from '../renderers/MoleculeViewer';
import { useAppStore } from '../store';
import styles from './TourSelector.module.css';

interface TourSelectorProps {
  viewer: MoleculeViewer | null;
}

const AUDIENCE_LABELS: Record<string, string> = {
  general: 'General',
  undergraduate: 'Undergraduate',
  advanced: 'Advanced',
};

export function TourSelector(props: TourSelectorProps) {
  const [state, actions] = useAppStore();

  const tours = createMemo(() => getToursForStructure(state.loadedLibraryId ?? ''));

  const handleStart = (tourId: string) => {
    const viewer = props.viewer;
    if (!viewer) return;

    const camera = viewer.getCameraState();
    actions.startTour(tourId, {
      representation: state.representation,
      colorScheme: state.colorScheme,
      cameraPosition: camera.position,
      cameraTarget: camera.target,
      visibleChains: Array.from(state.visibleChains),
    });
  };

  return (
    <Show when={tours().length > 0 && !state.activeTourId}>
      <div class={styles.section}>
        <h2 class={styles.heading}>Guided tours</h2>
        <ul class={styles.list}>
          <For each={tours()}>
            {(tour) => (
              <li>
                <button type="button" class={styles.tourBtn} onClick={() => handleStart(tour.id)}>
                  <span class={styles.tourTitle}>
                    {tour.title}
                    <Show when={state.completedTours[tour.id] === tour.steps.length - 1}>
                      <span class={styles.completedBadge}>Completed</span>
                    </Show>
                  </span>
                  <span class={styles.tourMeta}>
                    {AUDIENCE_LABELS[tour.audience] ?? tour.audience} · ~{tour.estimatedMinutes} min ·{' '}
                    {tour.steps.length} steps
                  </span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </div>
    </Show>
  );
}
