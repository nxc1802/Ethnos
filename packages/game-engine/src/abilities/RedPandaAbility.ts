import { ITribeAbility } from './AbilityRegistry';
import {
    Clan, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * RED PANDA / Sage (V1: Elf) — Keep cards from hand when playing a band.
 *
 * Trigger: ON_DISCARD
 * Effect: Instead of discarding ALL remaining cards when playing a band,
 *         keep up to (band size) cards (max 3).
 */
export class RedPandaAbility implements ITribeAbility {
    readonly tribe = Clan.RED_PANDA;
    readonly name = 'Sage Wisdom';
    readonly description = 'After playing a band with a Red Panda leader, keep up to 3 cards from your remaining hand instead of discarding all.';
    readonly triggerPhase = AbilityTriggerPhase.ON_DISCARD;

    execute(context: AbilityContext): AbilityResult {
        const maxKeep = Math.min(context.band.size, 3);

        return {
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: `May keep up to ${maxKeep} cards`,
                    maxKeep,
                },
                timestamp: Date.now(),
            }],
            followUpRequired: {
                type: 'choose_cards_to_keep',
                mandatory: false,
                count: maxKeep,
            },
        };
    }
}
