import { createMemo, For, Show } from 'solid-js';
import { useAppStore } from '../store';
import type { ColorScheme, RepresentationMode } from '../parsers/types';
import type { MoleculeViewer } from '../renderers/MoleculeViewer';
import { isPolymerChain } from '../utils/polymerChains';
import { TourSelector } from './TourSelector';
import styles from './ControlsPanel.module.css';

interface ControlsPanelProps {
  viewer: MoleculeViewer | null;
}

const REPRESENTATIONS: { mode: RepresentationMode; label: string }[] = [
  { mode: 'ball-and-stick', label: 'Ball & Stick' },
  { mode: 'space-filling', label: 'Space Fill' },
  { mode: 'ribbon', label: 'Ribbon' },
  { mode: 'backbone', label: 'Backbone' },
];

const COLOR_SCHEMES: { scheme: ColorScheme; label: string }[] = [
  { scheme: 'element', label: 'Element (CPK)' },
  { scheme: 'chain', label: 'Chain' },
  { scheme: 'residueType', label: 'Residue Type' },
  { scheme: 'bFactor', label: 'B-Factor' },
  { scheme: 'secondaryStructure', label: 'Secondary Structure' },
];

export function ControlsPanel(props: ControlsPanelProps) {
  const [state, actions] = useAppStore();

  const polymerChains = createMemo(() => {
    const data = state.data;
    return data ? data.chains.filter((chain) => isPolymerChain(chain, data.atoms)) : [];
  });

  const handleScreenshot = () => {
    const canvas = document.querySelector(
      '[data-testid="viewer-canvas"] canvas',
    ) as HTMLCanvasElement | null;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = 'molecule-screenshot.png';
    link.href = url;
    link.click();
  };

  return (
    <aside class={styles.panel}>
      <h2 class={styles.heading}>Display</h2>

      <div class={styles.section}>
        <span class={styles.label}>Representation</span>
        <div class={styles.buttonGroup}>
          <For each={REPRESENTATIONS}>
            {(option) => (
              <button
                type="button"
                class={{ [styles.active!]: state.representation === option.mode }}
                onClick={() => actions.setRepresentation(option.mode)}
              >
                {option.label}
              </button>
            )}
          </For>
        </div>
      </div>

      <div class={styles.section}>
        <label class={styles.label} for="color-scheme">
          Colour scheme
        </label>
        <select
          id="color-scheme"
          value={state.colorScheme}
          onChange={(e) => actions.setColorScheme(e.currentTarget.value as ColorScheme)}
          class={styles.select}
        >
          <For each={COLOR_SCHEMES}>
            {(option) => <option value={option.scheme}>{option.label}</option>}
          </For>
        </select>
      </div>

      <div class={styles.section}>
        <label class={styles.checkbox}>
          <input
            type="checkbox"
            checked={state.showHydrogens}
            onChange={(e) => actions.setShowHydrogens(e.currentTarget.checked)}
          />
          Show hydrogens
        </label>
      </div>

      <Show when={state.data && state.data.chains.length > 0}>
        <div class={styles.section}>
          <span class={styles.label}>Chains</span>
          <div class={styles.chainList}>
            <For each={polymerChains()}>
              {(chain) => (
                <label class={styles.checkbox}>
                  <input
                    type="checkbox"
                    checked={state.visibleChains.has(chain.id)}
                    onChange={() => actions.toggleChainVisibility(chain.id)}
                  />
                  Chain {chain.id}
                </label>
              )}
            </For>
          </div>
        </div>
      </Show>

      <button type="button" class={styles.screenshotBtn} onClick={handleScreenshot}>
        Screenshot
      </button>

      <TourSelector viewer={props.viewer} />
    </aside>
  );
}
