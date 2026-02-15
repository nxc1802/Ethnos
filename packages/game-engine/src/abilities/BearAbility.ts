import { ITribeAbility } from './AbilityRegistry';
import {
    Clan, AbilityTriggerPhase, AbilityContext, AbilityResult,
    GameState, PlayerState, ScoringModification,
    BEAR_GLORY_TABLE,
} from '../types';

/**
 * BEAR (V1: Giant) — Compete for the Bear Token; bonus glory at age end.
 *
 * Trigger: ON_BAND_PLAYED
 * Effect: When playing a Bear-led band, if band size >= current bearer's
 *         band size, claim/steal the Bear token.
 *         At age scoring, token holder gets bonus glory based on band size.
 */
export class BearAbility implements ITribeAbility {
    readonly tribe = Clan.BEAR;
    readonly name = 'Towering Presence';
    readonly description = 'Compete for the Bear Token. At age end, the holder scores bonus Glory based on their largest Bear-led band size.';
    readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

    execute(context: AbilityContext): AbilityResult {
        const { gameState, player, band } = context;
        const events: AbilityResult['events'] = [];
        const stateChanges: Partial<GameState> = {};
        const playerChanges: Partial<PlayerState> = {};

        const isNewLargest = band.size > gameState.bearMaxBandSize;
        const isFirstClaim = gameState.bearTokenHolder === null;

        if (isNewLargest || isFirstClaim) {
            stateChanges.bearTokenHolder = player.id;
            stateChanges.bearMaxBandSize = band.size;

            // Remove from previous holder
            if (gameState.bearTokenHolder && gameState.bearTokenHolder !== player.id) {
                stateChanges.players = gameState.players.map(p => {
                    if (p.id === gameState.bearTokenHolder) {
                        return { ...p, hasBearToken: false, bearLargestBandSize: 0 };
                    }
                    return p;
                });
            }

            playerChanges.hasBearToken = true;
            playerChanges.bearLargestBandSize = band.size;

            events.push({
                type: 'ability_triggered',
                playerId: player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: isFirstClaim ? 'Claimed Bear token' : 'Stole Bear token',
                    bandSize: band.size,
                    previousHolder: gameState.bearTokenHolder,
                },
                timestamp: Date.now(),
            });
        }

        return { stateChanges, playerChanges, events };
    }

    scoringModification(player: PlayerState, _state: GameState): ScoringModification {
        if (!player.hasBearToken) return {};
        const size = Math.min(player.bearLargestBandSize, 6);
        return {
            bonusGlory: BEAR_GLORY_TABLE[size] || 0,
            source: 'bear_token',
        };
    }
}
