export const MODERATION_STATES = ["pending", "approved", "rejected"] as const;
export type ModerationState = (typeof MODERATION_STATES)[number];

export interface ModerationActor {
  role?: string | null;
}

const ALLOWED: Record<ModerationState, ModerationState[]> = {
  pending: ["approved", "rejected"],
  approved: ["rejected"],
  rejected: ["approved"],
};

function assertKnown(state: string): asserts state is ModerationState {
  if (!MODERATION_STATES.includes(state as ModerationState)) {
    throw new Error(`Unknown moderation state "${state}"`);
  }
}

export function assertModerationTransition(
  from: ModerationState,
  to: ModerationState,
  actor: ModerationActor,
): void {
  assertKnown(from);
  assertKnown(to);
  if (actor.role !== "admin") {
    throw new Error("Only an administrator can change a moderation state");
  }
  if (!ALLOWED[from].includes(to)) {
    throw new Error(`Cannot change moderation state from "${from}" to "${to}"`);
  }
}
