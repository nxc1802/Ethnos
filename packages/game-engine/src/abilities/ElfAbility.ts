import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * ELF — Keep 1–3 cards from your hand when playing a band.
 *
 * Trigger: ON_DISCARD
 * Effect: Instead of discarding ALL remaining cards when playing a band,
 *         keep up to (band size) cards (max 3).
 */
export class ElfAbility implements ITribeAbility {
    readonly tribe = Tribe.ELF;
    readonly name = 'Forest Wisdom';
    readonly description = 'After playing a band with an Elf leader, keep up to 3 cards from your remaining hand instead of discarding all.';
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
