import { markRaw } from 'solid-js';
import type { Atom, Measurement } from '../parsers/types';
import { atomDistance } from '../utils/geometryUtils';
import type { SliceSetter } from './types';

export interface SelectionState {
  /** Atoms are raw objects from `MoleculeData`; they are stored raw (not proxied). */
  selectedAtom: Atom | null;
  measurements: Measurement[];
  highlightedChain: string | null;
  pendingMeasureAtom: Atom | null;
}

export interface SelectionActions {
  selectAtom: (atom: Atom | null) => void;
  setHighlightedChain: (chainID: string | null) => void;
  addMeasurementPair: (atom: Atom) => void;
  clearMeasurements: () => void;
}

let measureId = 0;

const raw = <T extends object>(value: T | null): T | null => (value ? markRaw(value) : null);

export const initialSelectionState = (): SelectionState => ({
  selectedAtom: null,
  measurements: [],
  highlightedChain: null,
  pendingMeasureAtom: null,
});

export function createSelectionActions(set: SliceSetter<SelectionState>): SelectionActions {
  return {
    selectAtom: (atom) =>
      set((s) => {
        s.selectedAtom = raw(atom);
      }),

    setHighlightedChain: (highlightedChain) =>
      set((s) => {
        s.highlightedChain = highlightedChain;
      }),

    addMeasurementPair: (atom) =>
      set((s) => {
        const pending = s.pendingMeasureAtom;
        if (!pending) {
          s.pendingMeasureAtom = raw(atom);
          s.selectedAtom = raw(atom);
          return;
        }

        if (pending.serial === atom.serial) return;

        measureId += 1;
        s.measurements.push(
          markRaw({
            id: `m-${measureId}`,
            atomA: pending,
            atomB: atom,
            distance: atomDistance(pending, atom),
          }),
        );
        s.pendingMeasureAtom = null;
        s.selectedAtom = raw(atom);
      }),

    clearMeasurements: () =>
      set((s) => {
        s.measurements.length = 0;
        s.pendingMeasureAtom = null;
      }),
  };
}
