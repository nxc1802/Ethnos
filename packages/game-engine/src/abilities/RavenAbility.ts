import { ITribeAbility } from './AbilityRegistry';
import {
    Clan, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * RAVEN (V1: Skeleton) — Draw cards equal to party size.
 *
 * V2 Change: Draw cards = band size (was fixed at 2 in V1).
 * After discarding remaining hand, draw from deck.
 *
 * Trigger: ON_BAND_PLAYED
 * Effect: After playing this band and discarding, draw cards
 *         from deck equal to the size of the band played.
 */
export class RavenAbility implements ITribeAbility {
    readonly tribe = Clan.RAVEN;
    readonly name = 'Dark Gathering';
    readonly description = 'After playing this band, draw cards from the deck equal to the band size.';
    readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

    execute(context: AbilityContext): AbilityResult {
        const drawCount = context.band.size;

        return {
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: `Draw ${drawCount} cards from deck`,
                    drawCount,
                },
                timestamp: Date.now(),
            }],
            followUpRequired: {
                type: 'draw_cards',
                mandatory: true,
                count: drawCount,
            },
        };
    }
}
