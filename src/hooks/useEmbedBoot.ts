import { createEffect, createMemo, onSettled } from 'solid-js';
import { getLibraryEntry } from '../data/library';
import { getTourById } from '../data/tours';
import { useStructureLoader } from './useStructureLoader';
import { useAppStore } from '../store';
import { parseEmbedParams } from '../utils/embedUrl';

/** Boot embed mode from URL params: load structure and auto-start tour */
export function useEmbedBoot(): void {
  const [state, actions] = useAppStore();
  const { fetchAndLoad } = useStructureLoader();

  // Runs once after the first settle (replaces the React `booted` ref + mount effect).
  onSettled(() => {
    const params = parseEmbedParams();
    if (!params.embed) return;

    actions.setEmbedMode(true);
    actions.setLibraryExpanded(false);

    const tour = params.tourId ? getTourById(params.tourId) : undefined;
    const structureId = params.structureId ?? tour?.structureId;

    if (tour) {
      actions.setPendingEmbedTourId(tour.id);
    }

    if (structureId) {
      const entry = getLibraryEntry(structureId);
      void fetchAndLoad(structureId, entry);
    }
  });

  // The tour id becomes "ready" once its structure has finished loading. A memo keeps the
  // effect from re-firing on unrelated store writes.
  const readyTourId = createMemo(() =>
    state.pendingEmbedTourId && !state.loading && state.data ? state.pendingEmbedTourId : null,
  );

  createEffect(
    () => {
      const tourId = readyTourId();
      if (!tourId) return null;
      // Read everything the apply phase needs here, in the tracked compute.
      return {
        tourId,
        data: state.data!,
        representation: state.representation,
        colorScheme: state.colorScheme,
      };
    },
    (ready) => {
      if (!ready) return;
      const tour = getTourById(ready.tourId);
      if (!tour) {
        actions.setPendingEmbedTourId(null);
        return;
      }

      const polymerIds = ready.data.chains.filter((c) => c.residues.length > 1).map((c) => c.id);
      actions.startTour(ready.tourId, {
        representation: ready.representation,
        colorScheme: ready.colorScheme,
        cameraPosition: [0, 0, 0],
        cameraTarget: [0, 0, 0],
        visibleChains: polymerIds.length > 0 ? polymerIds : ['A', 'B'],
      });
      actions.setPendingEmbedTourId(null);
    },
  );
}
