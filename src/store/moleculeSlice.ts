import { markRaw } from 'solid-js';
import type { MoleculeData } from '../parsers/types';
import type { SliceSetter } from './types';

export interface MoleculeState {
  /**
   * Parsed structure. Marked raw so the store hands the same plain object to Three.js
   * instead of wrapping tens of thousands of atoms in proxies. Always replaced, never mutated.
   */
  data: MoleculeData | null;
  loading: boolean;
  error: string | null;
  /** Increments on each new structure load so the viewer can detect fresh files */
  structureVersion: number;
}

export interface MoleculeActions {
  setData: (data: MoleculeData) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updateBonds: (bonds: MoleculeData['bonds']) => void;
  updateSecondaryStructure: (
    residues: Array<{ seq: number; chainID: string; secondaryStructure?: 'helix' | 'sheet' | 'loop' }>,
  ) => void;
  clearMolecule: () => void;
}

export const initialMoleculeState = (): MoleculeState => ({
  data: null,
  loading: false,
  error: null,
  structureVersion: 0,
});

export function createMoleculeActions(set: SliceSetter<MoleculeState>): MoleculeActions {
  return {
    setData: (data) =>
      set((s) => {
        s.data = markRaw(data);
        s.error = null;
        s.structureVersion += 1;
      }),

    setLoading: (loading) =>
      set((s) => {
        s.loading = loading;
      }),

    setError: (error) =>
      set((s) => {
        s.error = error;
        s.loading = false;
      }),

    updateBonds: (bonds) =>
      set((s) => {
        if (!s.data) return;
        s.data = markRaw({ ...s.data, bonds });
      }),

    updateSecondaryStructure: (residues) =>
      set((s) => {
        const data = s.data;
        if (!data) return;
        const chains = data.chains.map((chain) => ({
          ...chain,
          residues: chain.residues.map((residue) => {
            const updated = residues.find((r) => r.chainID === chain.id && r.seq === residue.seq);
            return updated?.secondaryStructure
              ? { ...residue, secondaryStructure: updated.secondaryStructure }
              : residue;
          }),
        }));
        s.data = markRaw({ ...data, chains });
      }),

    clearMolecule: () =>
      set((s) => {
        s.data = null;
        s.error = null;
        s.loading = false;
        s.structureVersion = 0;
      }),
  };
}
