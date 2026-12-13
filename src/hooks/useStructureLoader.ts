import { processMoleculeInWorker } from '../engine/processMolecule';
import { parseMoleculeFile } from '../parsers/parseMoleculeFile';
import type { LibraryEntry, MoleculeData } from '../parsers/types';
import { useAppStore } from '../store';
import { getPolymerChainIds } from '../utils/polymerChains';
import { fetchRCSBStructureCached } from '../utils/rcsbCache';

// Shared across all hook consumers so library and file upload do not leak workers
let workerCleanup: (() => void) | null = null;

export interface StructureLoader {
  loadMolecule: (data: MoleculeData, sourceName: string, entry?: LibraryEntry) => void;
  loadFromFile: (file: File) => Promise<void>;
  fetchAndLoad: (accession: string, entry?: LibraryEntry) => Promise<void>;
}

/**
 * Call from a component body (it reads the store context). The returned functions are
 * plain imperative entry points for event handlers and async code; no memoisation needed.
 */
export function useStructureLoader(): StructureLoader {
  const [state, actions] = useAppStore();

  const loadMolecule = (data: MoleculeData, sourceName: string, entry?: LibraryEntry) => {
    workerCleanup?.();

    if (state.activeTourId) {
      actions.exitTour();
    }

    actions.setLoading(true);
    actions.setError(null);
    actions.clearMeasurements();
    actions.selectAtom(null);
    const polymerIds = getPolymerChainIds(data);
    actions.setVisibleChains(
      new Set(polymerIds.length > 0 ? polymerIds : data.chains.map((c) => c.id)),
    );
    actions.setData(data);

    if (entry) {
      actions.setRepresentation(entry.defaultRepresentation);
      actions.setColorScheme(entry.defaultColorScheme);
    }
    // Track accession so guided tours can match the loaded structure
    const accession = entry?.id ?? sourceName.trim().toUpperCase();
    actions.setLoadedLibraryId(/^[A-Z0-9]{4}$/.test(accession) ? accession : null);

    actions.setLibraryExpanded(false);
    actions.addRecentlyViewed(sourceName);

    let pending = 3;
    workerCleanup = processMoleculeInWorker(data, (result) => {
      if (result.type === 'bonds') {
        actions.updateBonds(result.bonds);
      } else if (result.type === 'secondaryStructure') {
        actions.updateSecondaryStructure(result.residues);
      } else if (result.type === 'error') {
        actions.setError(result.message);
      }

      pending -= 1;
      if (pending <= 0) actions.setLoading(false);
    });
  };

  const loadFromFile = async (file: File) => {
    try {
      const text = await file.text();
      const data = parseMoleculeFile(file.name, text);
      loadMolecule(data, file.name);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse file';
      actions.setError(message);
      actions.setLoading(false);
    }
  };

  const fetchAndLoad = async (accession: string, entry?: LibraryEntry) => {
    try {
      actions.setLoading(true);
      actions.setError(null);
      const id = accession.trim().toUpperCase();
      const data = await fetchRCSBStructureCached(id);
      loadMolecule(data, id, entry);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Fetch failed';
      actions.setError(message);
      actions.setLoading(false);
    }
  };

  return { loadMolecule, loadFromFile, fetchAndLoad };
}
