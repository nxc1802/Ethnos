import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
    GameState, PlayerState, ScoringModification, ORC_GLORY_TABLE,
} from '../types';

/**
 * ORC — Gain an Orc horde token when playing an Orc-led band.
 *
 * Trigger: ON_BAND_PLAYED
 * Effect: Player gains 1 Orc horde token.
 *         At age scoring, tokens convert to bonus glory.
 */
export class OrcAbility implements ITribeAbility {
    readonly tribe = Tribe.ORC;
    readonly name = 'War Horde';
    readonly description = 'Gain an Orc horde token. At age end, convert tokens to bonus Glory.';
    readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

    execute(context: AbilityContext): AbilityResult {
        const newTokens = context.player.orcTokens + 1;

        return {
            playerChanges: {
                orcTokens: newTokens,
            },
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: `Orc horde tokens: ${newTokens}`,
                    orcTokens: newTokens,
                },
                timestamp: Date.now(),
            }],
        };
    }

    scoringModification(player: PlayerState, _state: GameState): ScoringModification {
        if (player.orcTokens === 0) return {};
        const cappedTokens = Math.min(player.orcTokens, 4);
        return {
            bonusGlory: ORC_GLORY_TABLE[cappedTokens] || 0,
            source: 'orc_horde',
        };
    }
}
