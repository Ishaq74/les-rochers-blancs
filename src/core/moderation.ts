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

export function createModerationPolicy() {
  return {
    isPubliclyVisible(state: ModerationState): boolean {
      assertKnown(state);
      return state === "approved";
    },

    canTransition(from: ModerationState, to: ModerationState, actor: ModerationActor): boolean {
      assertKnown(from);
      assertKnown(to);
      if (actor.role !== "admin") return false;
      return ALLOWED[from].includes(to);
    },

    assertTransition(from: ModerationState, to: ModerationState, actor: ModerationActor): void {
      assertKnown(from);
      assertKnown(to);
      if (actor.role !== "admin") {
        throw new Error("Only an administrator can change a moderation state");
      }
      if (!ALLOWED[from].includes(to)) {
        throw new Error(`Cannot change moderation state from "${from}" to "${to}"`);
      }
    },

    labelKey(state: ModerationState): ModerationState {
      assertKnown(state);
      return state;
    },
  };
}

export const moderation = createModerationPolicy();
