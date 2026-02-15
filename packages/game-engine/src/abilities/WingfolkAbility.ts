import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * WINGFOLK — Can place control in ANY kingdom regardless of leader color.
 *
 * Trigger: ON_CONTROL_CHECK (passive override)
 * Effect: Wingfolk leaders treat their color as wild for control placement.
 *         This is handled in ControlManager directly.
 */
export class WingfolkAbility implements ITribeAbility {
    readonly tribe = Tribe.WINGFOLK;
    readonly name = 'Sky Dominion';
    readonly description = 'Wingfolk leaders can place control tokens in any kingdom, regardless of card color.';
    readonly triggerPhase = AbilityTriggerPhase.ON_CONTROL_CHECK;

    execute(context: AbilityContext): AbilityResult {
        // Passive — handled in ControlManager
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
