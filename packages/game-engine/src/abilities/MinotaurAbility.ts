import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * MINOTAUR — Reduced control placement requirement.
 *
 * Trigger: ON_CONTROL_CHECK
 * Effect: When a Minotaur leads a band, the band size requirement
 *         for placing control is reduced by 1. (>= instead of >)
 *         This is handled in ControlManager.
 */
export class MinotaurAbility implements ITribeAbility {
    readonly tribe = Tribe.MINOTAUR;
    readonly name = 'Brute Force';
    readonly description = 'Minotaur leaders reduce the band size needed to place control by 1.';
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
                    effect: 'Control placement requirement reduced by 1',
                },
                timestamp: Date.now(),
            }],
        };
    }
}
