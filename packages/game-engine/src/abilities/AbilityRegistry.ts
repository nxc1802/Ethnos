import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
    GameState, PlayerState, Band, GameEvent, ScoringModification,
} from '../types';

/**
 * Interface that all tribe abilities must implement.
 */
export interface ITribeAbility {
    readonly tribe: Tribe;
    readonly name: string;
    readonly description: string;
    readonly triggerPhase: AbilityTriggerPhase;

    /**
     * Called when this tribe's ability should trigger.
     * Return AbilityResult with state changes and events.
     */
    execute(context: AbilityContext): AbilityResult;

    /**
     * Optional: modify scoring at end of age.
     */
    scoringModification?(player: PlayerState, state: GameState): ScoringModification;
}

/**
 * Registry for all tribe abilities — plugin architecture.
 */
export class AbilityRegistry {
    private abilities: Map<Tribe, ITribeAbility> = new Map();

    register(ability: ITribeAbility): void {
        this.abilities.set(ability.tribe, ability);
    }

    get(tribe: Tribe): ITribeAbility | undefined {
        return this.abilities.get(tribe);
    }

    has(tribe: Tribe): boolean {
        return this.abilities.has(tribe);
    }

    getAll(): ITribeAbility[] {
        return Array.from(this.abilities.values());
    }

    /**
     * Get abilities that are active in the current game (based on selected tribes).
     */
    getActiveAbilities(activeTribesList: Tribe[]): ITribeAbility[] {
        return activeTribesList
            .map(tribe => this.abilities.get(tribe))
            .filter((a): a is ITribeAbility => a !== undefined);
    }
}
