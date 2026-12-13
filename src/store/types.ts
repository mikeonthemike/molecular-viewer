/**
 * Each slice owns a subset of the app store. It receives a setter whose draft is typed to
 * that subset, so a slice cannot reach into another slice's state by accident.
 */
export type SliceSetter<S> = (fn: (draft: S) => void) => void;
