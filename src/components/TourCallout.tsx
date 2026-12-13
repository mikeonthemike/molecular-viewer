import type { TourStep } from '../parsers/types';
import styles from './TourCallout.module.css';

interface TourCalloutProps {
  step: TourStep;
  stepIndex: number;
  totalSteps: number;
}

export function TourCallout(props: TourCalloutProps) {
  return (
    <div class={styles.callout} role="status" aria-live="polite">
      <span class={styles.stepLabel}>
        Step {props.stepIndex + 1} of {props.totalSteps}
      </span>
      <h3 class={styles.title}>{props.step.title}</h3>
      <p class={styles.body}>{props.step.body}</p>
    </div>
  );
}
