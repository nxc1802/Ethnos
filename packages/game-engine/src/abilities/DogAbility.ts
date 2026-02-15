import { ITribeAbility } from './AbilityRegistry';
import {
    Clan, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * DOG (V1: Halfling) — Normal cards with colors. At age end, ALL Dog cards
 * are discarded from everywhere (hands, market, played bands scoring area).
 *
 * V2 Change: Dogs now HAVE colors (can place control as leader).
 * But at end of each age, all Dog cards are removed.
 *
 * Trigger: ON_AGE_END
 * Effect: All Dog cards are removed from hands, market, and played band areas.
 *         Dogs have 12 cards (normal count, 2 per color) — NOT double like V1 Halflings.
 */
export class DogAbility implements ITribeAbility {
    readonly tribe = Clan.DOG;
    readonly name = 'Loyal Companion';
    readonly description = 'Dog cards have colors and can place control. At the end of each age, all Dog cards are discarded from everywhere.';
    readonly triggerPhase = AbilityTriggerPhase.ON_AGE_END;

    execute(context: AbilityContext): AbilityResult {
        // The actual removal logic is handled in GameEngine during age end processing
        return {
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: 'All Dog cards removed at age end',
                },
                timestamp: Date.now(),
            }],
        };
    }
}
