import { Show } from 'solid-js';
import { useAppStore } from '../store';
import styles from './SelectionInfo.module.css';

export function SelectionInfo() {
  const [state] = useAppStore();

  return (
    <Show
      when={state.selectedAtom}
      fallback={
        <div class={styles.panel}>
          <p class={styles.empty}>Click an atom to inspect</p>
        </div>
      }
    >
      {(atom) => (
        <div class={styles.panel}>
          <h3 class={styles.heading}>Selected atom</h3>
          <dl class={styles.list}>
            <div>
              <dt>Element</dt>
              <dd>{atom().element}</dd>
            </div>
            <div>
              <dt>Atom name</dt>
              <dd>{atom().name}</dd>
            </div>
            <div>
              <dt>Residue</dt>
              <dd>
                {atom().residueName} {atom().residueSeq}
              </dd>
            </div>
            <div>
              <dt>Chain</dt>
              <dd>{atom().chainID}</dd>
            </div>
            <div>
              <dt>Coordinates (Å)</dt>
              <dd>
                {atom().x.toFixed(2)}, {atom().y.toFixed(2)}, {atom().z.toFixed(2)}
              </dd>
            </div>
            <Show when={atom().bFactor !== undefined}>
              <div>
                <dt>B-factor</dt>
                <dd>{atom().bFactor?.toFixed(2)}</dd>
              </div>
            </Show>
          </dl>
        </div>
      )}
    </Show>
  );
}
