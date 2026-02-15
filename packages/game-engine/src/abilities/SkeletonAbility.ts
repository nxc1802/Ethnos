import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * SKELETON — Draw 2 cards from the deck after playing this band.
 *
 * Trigger: ON_BAND_PLAYED
 * Effect: Player immediately draws 2 cards from the top of the deck.
 */
export class SkeletonAbility implements ITribeAbility {
    readonly tribe = Tribe.SKELETON;
    readonly name = 'Rise Again';
    readonly description = 'After playing this band, draw 2 cards from the deck.';
    readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

    execute(context: AbilityContext): AbilityResult {
        return {
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: 'Draw 2 cards from deck',
                },
                timestamp: Date.now(),
            }],
            followUpRequired: {
                type: 'draw_cards',
                mandatory: true,
                count: 2,
            },
        };
    }
}
