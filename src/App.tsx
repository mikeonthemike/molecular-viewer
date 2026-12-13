import { createMemo, createSignal, Show } from 'solid-js';
import { AppHeader } from './components/AppHeader';
import { ControlsPanel } from './components/ControlsPanel';
import { LibraryBrowser } from './components/LibraryBrowser';
import { MeasureOverlay } from './components/MeasureOverlay';
import { SelectionInfo } from './components/SelectionInfo';
import { TourCallout } from './components/TourCallout';
import { TourPlayer } from './components/TourPlayer';
import { ViewerCanvas } from './components/ViewerCanvas';
import { getTourById } from './data/tours';
import { useEmbedBoot } from './hooks/useEmbedBoot';
import type { MoleculeViewer } from './renderers/MoleculeViewer';
import { useAppStore } from './store';
import styles from './App.module.css';

export function App() {
  const [state] = useAppStore();
  const [viewer, setViewer] = createSignal<MoleculeViewer | null>(null);

  useEmbedBoot();

  const showLibrary = () => !state.embedMode && (state.data === null || state.libraryExpanded);
  const tour = createMemo(() => (state.activeTourId ? getTourById(state.activeTourId) : undefined));
  const tourStep = createMemo(() => tour()?.steps[state.currentStepIndex]);

  // A component, not a shared JSX value: Solid JSX creates real DOM nodes, so each branch
  // below needs its own instance (React could reuse one element description in two places).
  const ViewerArea = () => (
    <div class={styles.viewerArea}>
      <ViewerCanvas onViewer={(v) => setViewer(() => v)} />
      <Show when={tourStep()}>
        {(step) => (
          <TourCallout
            step={step()}
            stepIndex={state.currentStepIndex}
            totalSteps={tour()?.steps.length ?? 0}
          />
        )}
      </Show>
      <Show when={state.activeTourId}>
        <TourPlayer />
      </Show>
      <MeasureOverlay />
    </div>
  );

  return (
    <Show
      when={!state.embedMode}
      fallback={
        <div class={styles.app}>
          <ViewerArea />
        </div>
      }
    >
      <div class={styles.app}>
        <AppHeader mode={showLibrary() ? 'library' : 'viewer'} />

        <Show when={!showLibrary()} fallback={<LibraryBrowser />}>
          <div class={styles.main}>
            <ControlsPanel viewer={viewer()} />
            <ViewerArea />
          </div>
          <SelectionInfo />
        </Show>
      </div>
    </Show>
  );
}
