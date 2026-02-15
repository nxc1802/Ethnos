import { ITribeAbility } from './AbilityRegistry';
import {
    Clan, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * DEER (V1: Wingfolk) — Can place control in ANY kingdom regardless of leader color.
 *
 * Trigger: ON_CONTROL_CHECK (passive override)
 * Effect: Deer leaders treat their color as wild for control placement.
 *         This is handled in ControlManager directly.
 */
export class DeerAbility implements ITribeAbility {
    readonly tribe = Clan.DEER;
    readonly name = 'Forest Wanderer';
    readonly description = 'Deer leaders can place control tokens in any kingdom, regardless of card color.';
    readonly triggerPhase = AbilityTriggerPhase.ON_CONTROL_CHECK;

    execute(context: AbilityContext): AbilityResult {
        return {
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: 'Can place control in any kingdom',
                },
                timestamp: Date.now(),
            }],
        };
    }
}
