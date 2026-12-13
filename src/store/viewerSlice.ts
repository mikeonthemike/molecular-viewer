import type { ColorScheme, RepresentationMode } from '../parsers/types';
import type { SliceSetter } from './types';

export interface ViewerState {
  representation: RepresentationMode;
  colorScheme: ColorScheme;
  showHydrogens: boolean;
  /** A Set is not wrappable by Solid stores, so it is a leaf value: replace it, never mutate it. */
  visibleChains: Set<string>;
}

export interface ViewerActions {
  setRepresentation: (mode: RepresentationMode) => void;
  setColorScheme: (scheme: ColorScheme) => void;
  setShowHydrogens: (show: boolean) => void;
  setVisibleChains: (chains: Set<string>) => void;
  toggleChainVisibility: (chainID: string) => void;
}

export const initialViewerState = (): ViewerState => ({
  representation: 'ball-and-stick',
  colorScheme: 'element',
  showHydrogens: true,
  visibleChains: new Set<string>(),
});

export function createViewerActions(set: SliceSetter<ViewerState>): ViewerActions {
  return {
    setRepresentation: (representation) =>
      set((s) => {
        s.representation = representation;
      }),

    setColorScheme: (colorScheme) =>
      set((s) => {
        s.colorScheme = colorScheme;
      }),

    setShowHydrogens: (showHydrogens) =>
      set((s) => {
        s.showHydrogens = showHydrogens;
      }),

    setVisibleChains: (visibleChains) =>
      set((s) => {
        s.visibleChains = visibleChains;
      }),

    toggleChainVisibility: (chainID) =>
      set((s) => {
        const next = new Set(s.visibleChains);
        if (next.has(chainID)) next.delete(chainID);
        else next.add(chainID);
        s.visibleChains = next;
      }),
  };
}
