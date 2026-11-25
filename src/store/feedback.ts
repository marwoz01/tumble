/**
 * Side-effect port for game feedback (haptics now, sound later).
 * The store calls it; the app plugs in a real implementation at startup, tests keep the no-op.
 */
export interface FeedbackPort {
  /** The block landed after a roll. */
  readonly roll: () => void;
  /** The block dropped into the goal. */
  readonly win: () => void;
}

const silent: FeedbackPort = { roll: () => undefined, win: () => undefined };

let current: FeedbackPort = silent;

export function setFeedback(port: FeedbackPort): void {
  current = port;
}

export function feedback(): FeedbackPort {
  return current;
}
