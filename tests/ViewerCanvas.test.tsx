import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@solidjs/testing-library';
import { captureArtifact } from '@solidjs/diagnostics';
import type { ParentComponent } from 'solid-js';
import { ViewerCanvas } from '../src/components/ViewerCanvas';
import { MoleculeViewer } from '../src/renderers/MoleculeViewer';
import { AppStoreContext, createAppStore } from '../src/store';

vi.mock('../src/renderers/MoleculeViewer', () => ({
  MoleculeViewer: vi.fn().mockImplementation(function () {
    return {
      load: vi.fn(),
      setRepresentation: vi.fn(),
      setColorScheme: vi.fn(),
      setShowHydrogens: vi.fn(),
      setVisibleChains: vi.fn(),
      clearMeasurements: vi.fn(),
      addMeasurement: vi.fn(),
      refreshBonds: vi.fn(),
      clearHighlights: vi.fn(),
      highlightResidues: vi.fn(),
      getCameraState: vi.fn(() => ({ position: [0, 0, 0], target: [0, 0, 0] })),
      animateCameraTo: vi.fn(() => Promise.resolve()),
      dispose: vi.fn(),
    };
  }),
}));

const StoreProvider: ParentComponent = (props) => (
  <AppStoreContext value={createAppStore()}>{props.children}</AppStoreContext>
);

describe('ViewerCanvas', () => {
  it('mounts without error and disposes on unmount', async () => {
    const { artifact } = await captureArtifact(
      async () => {
        const { unmount } = render(() => <ViewerCanvas />, { wrapper: StoreProvider });
        expect(screen.getByTestId('viewer-canvas')).toBeTruthy();
        // onSettled runs after the first settle; wait a microtask for the viewer to be created.
        await Promise.resolve();
        const instance = vi.mocked(MoleculeViewer).mock.results.at(-1)?.value as {
          dispose: ReturnType<typeof vi.fn>;
        };
        expect(instance).toBeTruthy();
        unmount();
        expect(instance.dispose).toHaveBeenCalledTimes(1);
      },
      { scenario: 'ViewerCanvas mount/unmount', attribution: false },
    );
    // Solid dev diagnostics (STRICT_READ_UNTRACKED, writes in owned scope, leaks…) stay clean.
    expect(artifact).toHaveNoDiagnostics();
  });
});
