/**
 * When scene-wide animations started, in seconds of the R3F clock. Written by the Director
 * (the first frame callback), read by every animated piece in the same frame.
 * Presentation only: game logic never reads this.
 */
export const timeline = {
  /** The board started popping in (a level was opened). */
  introAt: -Infinity,
  /** The block starts dropping in at this time (after the intro, or right after a restart). */
  dropAt: -Infinity,
  /** The board was reset without a full intro (restart, fall): restored pieces pop back in. */
  resetAt: -Infinity,
  /** The block dropped into the goal: celebration starts. */
  winAt: -Infinity,
  /** The block last landed after a roll. */
  landedAt: -Infinity,
  /** A platform ride started: which roll it belongs to, when, and how long it takes. */
  carry: { eventId: -1, at: -Infinity, seconds: 1 },
  /** Web preview screenshots: skip intros so a single rendered frame shows the finished scene. */
  instant: false,
};
