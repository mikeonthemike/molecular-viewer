import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { createRoot, flush } from 'solid-js';
import { createAppStore, initialAppState, type AppStore } from '../src/store';
import type { MoleculeData } from '../src/parsers/types';

const minimalData: MoleculeData = {
  atoms: [],
  bonds: [],
  chains: [{ id: 'A', residues: [] }],
  center: [0, 0, 0],
  boundingRadius: 10,
};

describe('store slices', () => {
  let state: AppStore[0];
  let actions: AppStore[1];
  let dispose: () => void;

  beforeEach(() => {
    // Fresh store per test (replaces Zustand's global setState reset). Solid stores need an owner.
    createRoot((d) => {
      dispose = d;
      [state, actions] = createAppStore({
        ...initialAppState(),
        recentlyViewed: [],
        completedTours: {},
      });
    });
  });

  afterEach(() => dispose());

  it('loads molecule data and increments structure version', () => {
    actions.setData(minimalData);
    flush();
    expect(state.data).toEqual(minimalData);
    expect(state.structureVersion).toBe(1);
    expect(state.error).toBeNull();
  });

  it('serves molecule data as the raw object (no store proxy handed to Three.js)', () => {
    actions.setData(minimalData);
    flush();
    expect(state.data).toBe(minimalData);
  });

  it('changes representation', () => {
    actions.setRepresentation('ribbon');
    flush();
    expect(state.representation).toBe('ribbon');
  });

  it('selects and clears atom', () => {
    const atom = {
      serial: 1,
      name: 'CA',
      element: 'C',
      residueName: 'ALA',
      chainID: 'A',
      residueSeq: 1,
      x: 0,
      y: 0,
      z: 0,
    };
    actions.selectAtom(atom);
    flush();
    expect(state.selectedAtom).toEqual(atom);
    actions.selectAtom(null);
    flush();
    expect(state.selectedAtom).toBeNull();
  });

  it('tracks recently viewed structures', () => {
    actions.addRecentlyViewed('1CRN');
    actions.addRecentlyViewed('1HHO');
    actions.addRecentlyViewed('1CRN');
    flush();

    const recent = [...state.recentlyViewed];
    expect(recent).toEqual(['1CRN', '1HHO']);
    expect(recent.length).toBeLessThanOrEqual(5);
  });

  it('filters library category and search', () => {
    actions.setActiveCategory('enzyme');
    flush();
    expect(state.activeCategory).toBe('enzyme');

    actions.setSearchQuery('lysozyme');
    flush();
    expect(state.searchQuery).toBe('lysozyme');
  });

  it('starts and exits a tour with saved viewer state', () => {
    const saved = {
      representation: 'ribbon' as const,
      colorScheme: 'chain' as const,
      cameraPosition: [0, 0, 100] as [number, number, number],
      cameraTarget: [0, 0, 0] as [number, number, number],
      visibleChains: ['A', 'B'],
    };

    actions.startTour('haemoglobin-oxygen', saved);
    flush();
    expect(state.activeTourId).toBe('haemoglobin-oxygen');
    expect(state.currentStepIndex).toBe(0);

    const restored = actions.exitTour();
    flush();
    expect(restored).toEqual(saved);
    expect(state.activeTourId).toBeNull();
    expect(state.restoredViewerState).toEqual(saved);
  });

  it('exitTour sees a tour started earlier in the same tick (no flush in between)', () => {
    const saved = {
      representation: 'ribbon' as const,
      colorScheme: 'chain' as const,
      cameraPosition: [0, 0, 100] as [number, number, number],
      cameraTarget: [0, 0, 0] as [number, number, number],
      visibleChains: ['A'],
    };
    actions.startTour('haemoglobin-oxygen', saved);
    expect(actions.exitTour()).toEqual(saved);
  });

  it('adds and clears measurements', () => {
    const a = {
      serial: 1,
      name: 'N',
      element: 'N',
      residueName: 'ALA',
      chainID: 'A',
      residueSeq: 1,
      x: 0,
      y: 0,
      z: 0,
    };
    const b = { ...a, serial: 2, name: 'CA', x: 1.5 };

    actions.addMeasurementPair(a);
    actions.addMeasurementPair(b);
    flush();
    expect(state.measurements).toHaveLength(1);
    expect(state.measurements[0]?.distance).toBeCloseTo(1.5);

    actions.clearMeasurements();
    flush();
    expect(state.measurements).toHaveLength(0);
  });
});
