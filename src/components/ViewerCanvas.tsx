import { createEffect, createSignal, onSettled, Show } from 'solid-js';
import { getTourById } from '../data/tours';
import { MoleculeViewer } from '../renderers/MoleculeViewer';
import { useAppStore } from '../store';
import { applyTourStep } from '../utils/applyTourStep';
import styles from './ViewerCanvas.module.css';

interface ViewerCanvasProps {
  /** Receives the live viewer once it exists, and `null` when it is disposed. */
  onViewer?: (viewer: MoleculeViewer | null) => void;
}

export function ViewerCanvas(props: ViewerCanvasProps) {
  const [state, actions] = useAppStore();
  let canvas: HTMLCanvasElement | undefined;

  // A signal (not a ref object): every bridge effect below tracks it, so effects that ran
  // before the viewer existed re-run once it does. This replaces React's rAF retry.
  const [viewer, setViewer] = createSignal<MoleculeViewer | null>(null);

  onSettled(() => {
    if (!canvas) return;
    const el = canvas;
    const instance = new MoleculeViewer(el);
    setViewer(instance);
    props.onViewer?.(instance);

    let clickTimer: ReturnType<typeof setTimeout> | null = null;

    const handleClick = (clientX: number, clientY: number, isDouble: boolean) => {
      const atom = instance.pickAtom(clientX, clientY);
      if (atom) {
        if (isDouble) {
          actions.addMeasurementPair(atom);
        } else {
          actions.selectAtom(atom);
        }
      } else if (isDouble) {
        actions.clearMeasurements();
      } else {
        actions.selectAtom(null);
      }
    };

    const onClick = (e: MouseEvent) => {
      if (e.detail === 2) return;
      if (clickTimer) clearTimeout(clickTimer);
      clickTimer = setTimeout(() => {
        handleClick(e.clientX, e.clientY, false);
      }, 250);
    };

    const onDblClick = (e: MouseEvent) => {
      if (clickTimer) clearTimeout(clickTimer);
      handleClick(e.clientX, e.clientY, true);
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length > 0 || e.changedTouches.length !== 1) return;
      const touch = e.changedTouches[0]!;
      handleClick(touch.clientX, touch.clientY, false);
    };

    el.addEventListener('click', onClick);
    el.addEventListener('dblclick', onDblClick);
    el.addEventListener('touchend', onTouchEnd);

    return () => {
      el.removeEventListener('click', onClick);
      el.removeEventListener('dblclick', onDblClick);
      el.removeEventListener('touchend', onTouchEnd);
      if (clickTimer) clearTimeout(clickTimer);
      instance.dispose();
      props.onViewer?.(null);
    };
  });

  // Store → MoleculeViewer bridge. Each effect reads its inputs in the compute phase and
  // talks to Three.js only in the apply phase. Effects run in creation order, matching the
  // React effect order (load before visibility/measurement updates).
  createEffect(
    () => ({ v: viewer(), data: state.data, version: state.structureVersion }),
    ({ v, data, version }) => {
      if (!v || !data || version === 0) return;
      v.load(data);
    },
  );

  createEffect(
    () => ({ v: viewer(), bonds: state.data?.bonds, version: state.structureVersion }),
    ({ v, bonds, version }) => {
      if (!v || !bonds || version === 0) return;
      v.refreshBonds(bonds);
    },
  );

  createEffect(
    () => ({ v: viewer(), representation: state.representation }),
    ({ v, representation }) => v?.setRepresentation(representation),
  );

  createEffect(
    () => ({ v: viewer(), colorScheme: state.colorScheme }),
    ({ v, colorScheme }) => v?.setColorScheme(colorScheme),
  );

  createEffect(
    () => ({ v: viewer(), showHydrogens: state.showHydrogens }),
    ({ v, showHydrogens }) => v?.setShowHydrogens(showHydrogens),
  );

  createEffect(
    () => ({ v: viewer(), chains: state.visibleChains }),
    ({ v, chains }) => {
      if (chains.size > 0) v?.setVisibleChains(chains);
    },
  );

  createEffect(
    // Spreading tracks the array's length and every index, not just the property.
    () => ({ v: viewer(), measurements: [...state.measurements] }),
    ({ v, measurements }) => {
      if (!v) return;
      v.clearMeasurements();
      for (const m of measurements) {
        v.addMeasurement(m.atomA, m.atomB);
      }
    },
  );

  // Apply tour step when active tour or step index changes
  createEffect(
    () => ({
      v: viewer(),
      data: state.data,
      tourId: state.activeTourId,
      stepIndex: state.currentStepIndex,
      version: state.structureVersion,
    }),
    ({ v, data, tourId, stepIndex }) => {
      if (!v || !data || !tourId) return;
      const step = getTourById(tourId)?.steps[stepIndex];
      if (!step) return;
      void applyTourStep(
        v,
        step,
        data,
        actions.setRepresentation,
        actions.setColorScheme,
        actions.setVisibleChains,
      );
    },
  );

  createEffect(
    () => ({ v: viewer(), touring: state.activeTourId !== null }),
    ({ v, touring }) => {
      if (!touring) v?.clearHighlights();
    },
  );

  // Restore pre-tour camera after exit
  createEffect(
    () => ({ v: viewer(), restored: state.restoredViewerState }),
    ({ v, restored }) => {
      if (!v || !restored) return;
      void v
        .animateCameraTo(restored.cameraPosition, restored.cameraTarget)
        .then(() => actions.clearRestoredViewerState());
    },
  );

  return (
    <div class={styles.container} data-testid="viewer-canvas">
      <canvas ref={(el) => (canvas = el)} class={styles.canvas} />
      <Show when={state.loading}>
        <div class={styles.loadingOverlay} aria-live="polite" aria-busy="true">
          <div class={styles.spinner} />
          <p class={styles.loadingText}>Loading structure…</p>
        </div>
      </Show>
    </div>
  );
}
