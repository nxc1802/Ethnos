import { ITribeAbility } from './AbilityRegistry';
import {
    Clan, AbilityTriggerPhase, AbilityContext, AbilityResult,
    PlayerState,
} from '../types';

/**
 * FOX (V1: Troll) — Collect fox tokens with value ≤ party size.
 *
 * V2 Change: Collect a token with value up to band size.
 * Fox tokens are used as tiebreaker: tied player with highest
 * total fox token value wins the tie (instead of just token count).
 *
 * Trigger: ON_BAND_PLAYED
 * Effect: Collect a fox token with value equal to band size.
 *         Fox tokens break kingdom ties by total value.
 */
export class FoxAbility implements ITribeAbility {
    readonly tribe = Clan.FOX;
    readonly name = 'Cunning Trickster';
    readonly description = 'Collect a Fox token with value equal to band size. Fox tokens break kingdom ties by total value.';
    readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

    execute(context: AbilityContext): AbilityResult {
        const tokenValue = context.band.size;
        const newFoxTokens = [...context.player.foxTokens, tokenValue];

        return {
            playerChanges: {
                foxTokens: newFoxTokens,
            } as Partial<PlayerState>,
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: `Fox token collected (value: ${tokenValue}). Total tokens: ${newFoxTokens.length}, total value: ${newFoxTokens.reduce((a, b) => a + b, 0)}`,
                    tokenValue,
                    foxTokens: newFoxTokens,
                },
                timestamp: Date.now(),
            }],
        };
    }
}
