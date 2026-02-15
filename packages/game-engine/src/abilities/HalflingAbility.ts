import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * HALFLING — Double card count (24 cards), but cannot place control as leader.
 *
 * Trigger: PASSIVE
 * Effect: Halflings have 24 cards in game (4 per color instead of 2).
 *         Halfling leaders CANNOT place control tokens.
 *         This is handled in ControlManager — not an active ability.
 */
export class HalflingAbility implements ITribeAbility {
    readonly tribe = Tribe.HALFLING;
    readonly name = 'Everywhere at Once';
    readonly description = 'Halflings have double the cards (24 instead of 12), but Halfling leaders cannot place control tokens.';
    readonly triggerPhase = AbilityTriggerPhase.PASSIVE;

    execute(context: AbilityContext): AbilityResult {
        // Passive — control restriction handled in ControlManager
        return {
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: 'No active effect (passive: double cards, no control)',
                },
                timestamp: Date.now(),
            }],
        };
    }
}
