import { ITribeAbility } from './AbilityRegistry';
import {
    Clan, AbilityTriggerPhase, AbilityContext, AbilityResult,
    PlayerState,
} from '../types';

/**
 * KOI (V1: Merfolk) — Advance on the Koi Board; grants extra control markers.
 *
 * V2 Change: Koi board is NOT reset between ages (persists).
 * Moving up the board based on party size grants ability to place
 * control in any kingdom.
 *
 * Trigger: ON_BAND_PLAYED
 * Effect: Advance on Koi board by number of cards in the band.
 *         At level >= 1, Koi leaders can place control in any kingdom.
 */
export class KoiAbility implements ITribeAbility {
    readonly tribe = Clan.KOI;
    readonly name = 'Flowing Current';
    readonly description = 'Advance on the Koi Board (persists across ages). At level 1+, Koi leaders can place control in any kingdom.';
    readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

    execute(context: AbilityContext): AbilityResult {
        // V2: Advance by band size (not just +1 like V1 Merfolk)
        const newLevel = context.player.koiBoardLevel + context.band.size;

        return {
            playerChanges: {
                koiBoardLevel: newLevel,
            } as Partial<PlayerState>,
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: `Koi board advanced to level ${newLevel}`,
                    boardLevel: newLevel,
                    advanced: context.band.size,
                },
                timestamp: Date.now(),
            }],
        };
    }
}
