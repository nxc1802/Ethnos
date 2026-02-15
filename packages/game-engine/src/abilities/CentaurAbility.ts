import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * CENTAUR — Play another band immediately after this one.
 *
 * Trigger: ON_BAND_PLAYED
 * Effect: Player may play one additional band from remaining hand cards.
 * The follow-up band also triggers its leader's ability.
 */
export class CentaurAbility implements ITribeAbility {
    readonly tribe = Tribe.CENTAUR;
    readonly name = 'Double March';
    readonly description = 'After playing this band, you may immediately play one more band from your remaining hand cards.';
    readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

    execute(context: AbilityContext): AbilityResult {
        return {
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: 'May play another band',
                },
                timestamp: Date.now(),
            }],
            followUpRequired: {
                type: 'play_another_band',
                mandatory: false,
                count: 1,
            },
        };
    }
}
