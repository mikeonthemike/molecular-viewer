import { createMemo, onSettled, Show } from 'solid-js';
import { getTourById } from '../data/tours';
import { useAppStore } from '../store';
import styles from './TourPlayer.module.css';

export function TourPlayer() {
  const [state, actions] = useAppStore();

  const tour = createMemo(() => (state.activeTourId ? getTourById(state.activeTourId) : undefined));
  const total = () => tour()?.steps.length ?? 0;
  const isLast = () => state.currentStepIndex >= total() - 1;

  const handleExit = () => {
    const restored = actions.exitTour();
    if (restored) {
      actions.setRepresentation(restored.representation);
      actions.setColorScheme(restored.colorScheme);
      actions.setVisibleChains(new Set(restored.visibleChains));
    }
  };

  const handleNext = () => {
    const current = tour();
    if (!current) return;
    if (isLast()) {
      actions.markTourCompleted(current.id, state.currentStepIndex);
      if (!state.embedMode) handleExit();
      return;
    }
    actions.nextStep(current.steps.length - 1);
  };

  const handlePrev = () => actions.prevStep();

  // Keyboard shortcuts: ← / → step through, Esc exits (not in embed mode). Handlers read
  // the store at key time, so the listener is registered once per mount.
  onSettled(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!state.activeTourId || !tour()) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'Escape' && !state.embedMode) {
        handleExit();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <Show when={tour()}>
      <div class={styles.player} role="toolbar" aria-label="Tour navigation">
        <button
          type="button"
          class={styles.navBtn}
          onClick={handlePrev}
          disabled={state.currentStepIndex === 0}
          aria-label="Previous step"
        >
          ◀ Prev
        </button>

        <div class={styles.progressWrap}>
          <div
            class={styles.progressBar}
            style={{ width: `${((state.currentStepIndex + 1) / total()) * 100}%` }}
          />
          <span class={styles.progressText}>
            {state.currentStepIndex + 1} / {total()}
          </span>
        </div>

        <button
          type="button"
          class={styles.navBtn}
          onClick={handleNext}
          aria-label={isLast() ? 'Finish tour' : 'Next step'}
        >
          {isLast() ? 'Finish' : 'Next ▶'}
        </button>

        <Show when={!state.embedMode}>
          <button type="button" class={styles.exitBtn} onClick={handleExit}>
            Exit tour
          </button>
        </Show>
      </div>
    </Show>
  );
}
