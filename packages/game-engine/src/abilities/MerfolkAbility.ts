import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * MERFOLK — Advance on Merfolk track; can place in any kingdom at track level ≥ 1.
 *
 * Trigger: ON_BAND_PLAYED
 * Effect: Each Merfolk-led band advances the player 1 step on the Merfolk track.
 *         At track level ≥ 1, Merfolk leaders can place control in any kingdom.
 *         (Control color override handled in ControlManager)
 */
export class MerfolkAbility implements ITribeAbility {
    readonly tribe = Tribe.MERFOLK;
    readonly name = 'Tidal Navigation';
    readonly description = 'Advance on the Merfolk track. At level 1+, Merfolk leaders can place control in any kingdom.';
    readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

    execute(context: AbilityContext): AbilityResult {
        const newLevel = context.player.merfolkTrackLevel + 1;

        return {
            playerChanges: {
                merfolkTrackLevel: newLevel,
            },
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: `Merfolk track advanced to level ${newLevel}`,
                    trackLevel: newLevel,
                },
                timestamp: Date.now(),
            }],
        };
    }
}
