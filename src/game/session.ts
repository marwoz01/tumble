import { initialState, step } from './rules';
import type { Direction, GameState, Level, StepOutcome, StepResult } from './types';

export type SessionStatus = 'playing' | 'fell' | 'won';

/** Everything about one attempt at a level. Immutable: every action returns a new session. */
export interface Session {
  readonly level: Level;
  readonly state: GameState;
  readonly moves: number;
  readonly status: SessionStatus;
}

export interface MoveResult {
  readonly session: Session;
  /** null when the move was not accepted (level already finished). */
  readonly outcome: StepOutcome | null;
  /** Details of the move for the scene (null when not accepted). */
  readonly step: StepResult | null;
}

export function createSession(level: Level): Session {
  return { level, state: initialState(level), moves: 0, status: 'playing' };
}

export function applyMove(session: Session, direction: Direction): MoveResult {
  if (session.status !== 'playing') return { session, outcome: null, step: null };
  const result = step(session.level, session.state, direction);
  const status: SessionStatus =
    result.outcome === 'fell' ? 'fell' : result.outcome === 'won' ? 'won' : 'playing';
  return {
    session: {
      level: session.level,
      state: result.state,
      moves: session.moves + 1,
      status,
    },
    outcome: result.outcome,
    step: result,
  };
}

export function restart(session: Session): Session {
  return createSession(session.level);
}
