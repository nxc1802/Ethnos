import { ITribeAbility } from './AbilityRegistry';
import {
    Clan, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * TIGER (V1: Minotaur) — Leader counts as 2 cards for control placement.
 *
 * V2 Change: Instead of reducing requirement by 1 (>= instead of >),
 * the Tiger leader counts as 2 cards, effectively adding +1 to band size
 * for the control placement check only.
 *
 * Trigger: ON_CONTROL_CHECK
 * Effect: Tiger leaders count as 2 cards for control placement check.
 *         (Band size for control = actual size + 1)
 *         For scoring, band counts as normal size.
 */
export class TigerAbility implements ITribeAbility {
    readonly tribe = Clan.TIGER;
    readonly name = 'Fierce Strength';
    readonly description = 'Tiger leaders count as 2 cards for control placement (band size +1 for placement check only).';
    readonly triggerPhase = AbilityTriggerPhase.ON_CONTROL_CHECK;

    execute(context: AbilityContext): AbilityResult {
        return {
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: 'Leader counts as 2 for control placement',
                },
                timestamp: Date.now(),
            }],
        };
    }
}
