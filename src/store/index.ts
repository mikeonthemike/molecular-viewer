import { createContext, createStore, useContext, type Store } from 'solid-js';
import { createLibraryActions, initialLibraryState, type LibraryActions, type LibraryState } from './librarySlice';
import { createMoleculeActions, initialMoleculeState, type MoleculeActions, type MoleculeState } from './moleculeSlice';
import { createSelectionActions, initialSelectionState, type SelectionActions, type SelectionState } from './selectionSlice';
import { createTourActions, initialTourState, type TourActions, type TourState } from './tourSlice';
import { createViewerActions, initialViewerState, type ViewerActions, type ViewerState } from './viewerSlice';

export type AppState = MoleculeState & ViewerState & SelectionState & LibraryState & TourState;
export type AppActions = MoleculeActions & ViewerActions & SelectionActions & LibraryActions & TourActions;

/** `[state, actions]`: read `state.x` inside JSX/memos/effect computes; call actions from handlers or effect apply phases. */
export type AppStore = readonly [state: Store<AppState>, actions: AppActions];

export function initialAppState(): AppState {
  return {
    ...initialMoleculeState(),
    ...initialViewerState(),
    ...initialSelectionState(),
    ...initialLibraryState(),
    ...initialTourState(),
  };
}

/**
 * One Solid store replaces the composed Zustand slices. Each slice still owns its own
 * actions; they all write through the same draft-first setter, so a multi-slice action
 * (e.g. loading a structure) lands as one batched update.
 */
export function createAppStore(initial: AppState = initialAppState()): AppStore {
  const [state, setState] = createStore<AppState>(initial);
  const set = (fn: (draft: AppState) => void) =>
    setState((draft) => {
      fn(draft);
    });

  const actions: AppActions = {
    ...createMoleculeActions(set),
    ...createViewerActions(set),
    ...createSelectionActions(set),
    ...createLibraryActions(set),
    ...createTourActions(set),
  };
  return [state, actions] as const;
}

/** Default-less context: rendering without `<AppStoreContext value={...}>` throws ContextNotFoundError. */
export const AppStoreContext = createContext<AppStore>();

export const useAppStore = (): AppStore => useContext(AppStoreContext);
