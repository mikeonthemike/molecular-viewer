import { markRaw } from 'solid-js';
import type { SavedViewerState } from '../parsers/types';
import type { SliceSetter } from './types';

const COMPLETED_TOURS_KEY = 'mv-completed-tours';

function loadCompletedTours(): Record<string, number> {
  try {
    const raw = localStorage.getItem(COMPLETED_TOURS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null) return {};
    return parsed as Record<string, number>;
  } catch {
    return {};
  }
}

function persistCompletedTours(completed: Record<string, number>): void {
  try {
    localStorage.setItem(COMPLETED_TOURS_KEY, JSON.stringify(completed));
  } catch {
    // localStorage may be unavailable
  }
}

export interface TourState {
  activeTourId: string | null;
  currentStepIndex: number;
  /** Snapshot taken when a tour starts; stored raw because it is only ever replaced. */
  savedViewerState: SavedViewerState | null;
  /** Set on exit so ViewerCanvas can restore the pre-tour camera */
  restoredViewerState: SavedViewerState | null;
  completedTours: Record<string, number>;
  embedMode: boolean;
  pendingEmbedTourId: string | null;
}

export interface TourActions {
  setEmbedMode: (embed: boolean) => void;
  setPendingEmbedTourId: (tourId: string | null) => void;
  startTour: (tourId: string, savedState: SavedViewerState) => void;
  exitTour: () => SavedViewerState | null;
  clearRestoredViewerState: () => void;
  nextStep: (maxIndex: number) => void;
  prevStep: () => void;
  goToStep: (index: number) => void;
  markTourCompleted: (tourId: string, stepIndex: number) => void;
}

export const initialTourState = (): TourState => ({
  activeTourId: null,
  currentStepIndex: 0,
  savedViewerState: null,
  restoredViewerState: null,
  completedTours: loadCompletedTours(),
  embedMode: false,
  pendingEmbedTourId: null,
});

export function createTourActions(set: SliceSetter<TourState>): TourActions {
  return {
    setEmbedMode: (embedMode) =>
      set((s) => {
        s.embedMode = embedMode;
      }),

    setPendingEmbedTourId: (pendingEmbedTourId) =>
      set((s) => {
        s.pendingEmbedTourId = pendingEmbedTourId;
      }),

    startTour: (tourId, savedState) =>
      set((s) => {
        s.activeTourId = tourId;
        s.currentStepIndex = 0;
        s.savedViewerState = markRaw(savedState);
      }),

    exitTour: () => {
      // Read through the draft: it already reflects writes queued earlier in this tick,
      // whereas the committed store would still show the pre-write value until flush.
      let restored: SavedViewerState | null = null;
      set((s) => {
        restored = s.savedViewerState;
        s.activeTourId = null;
        s.currentStepIndex = 0;
        s.savedViewerState = null;
        s.restoredViewerState = restored;
      });
      return restored;
    },

    clearRestoredViewerState: () =>
      set((s) => {
        s.restoredViewerState = null;
      }),

    nextStep: (maxIndex) =>
      set((s) => {
        s.currentStepIndex = Math.min(s.currentStepIndex + 1, maxIndex);
      }),

    prevStep: () =>
      set((s) => {
        s.currentStepIndex = Math.max(s.currentStepIndex - 1, 0);
      }),

    goToStep: (index) =>
      set((s) => {
        s.currentStepIndex = Math.max(0, index);
      }),

    markTourCompleted: (tourId, stepIndex) =>
      set((s) => {
        s.completedTours[tourId] = stepIndex;
        persistCompletedTours({ ...s.completedTours });
      }),
  };
}
