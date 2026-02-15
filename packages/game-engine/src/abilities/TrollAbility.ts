import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * TROLL — Gain a Troll token; troll tokens break kingdom ties.
 *
 * Trigger: ON_BAND_PLAYED
 * Effect: Player gains 1 Troll token.
 *         When tied for control in a kingdom, player with more
 *         Troll tokens wins the tie.
 *         (Tiebreaker handled in ScoringEngine / ControlManager)
 */
export class TrollAbility implements ITribeAbility {
    readonly tribe = Tribe.TROLL;
    readonly name = 'Stubborn Endurance';
    readonly description = 'Gain a Troll token. Troll tokens break ties for kingdom control.';
    readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

    execute(context: AbilityContext): AbilityResult {
        const newTokens = context.player.trollTokens + 1;

        return {
            playerChanges: {
                trollTokens: newTokens,
            },
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: `Troll tokens: ${newTokens}`,
                    trollTokens: newTokens,
                },
                timestamp: Date.now(),
            }],
        };
    }
}
