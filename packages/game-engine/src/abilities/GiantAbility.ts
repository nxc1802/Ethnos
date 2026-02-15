import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
    GameState, PlayerState, ScoringModification,
    GIANT_GLORY_TABLE,
} from '../types';

/**
 * GIANT — Compete for the Giant Token; bonus glory at age end.
 *
 * Trigger: ON_BAND_PLAYED
 * Effect: When playing a Giant-led band, if band size is larger than
 *         current giant token holder's band size, steal the Giant token.
 *         At age scoring, token holder gets bonus glory based on band size.
 */
export class GiantAbility implements ITribeAbility {
    readonly tribe = Tribe.GIANT;
    readonly name = 'Towering Presence';
    readonly description = 'Compete for the Giant Token. At age end, the holder scores bonus Glory based on their largest Giant-led band size.';
    readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

    execute(context: AbilityContext): AbilityResult {
        const { gameState, player, band } = context;
        const events: AbilityResult['events'] = [];
        const stateChanges: Partial<GameState> = {};
        const playerChanges: Partial<PlayerState> = {};

        const isNewLargest = band.size > gameState.giantMaxBandSize;
        const isFirstClaim = gameState.giantTokenHolder === null;

        if (isNewLargest || isFirstClaim) {
            // Steal/claim giant token
            stateChanges.giantTokenHolder = player.id;
            stateChanges.giantMaxBandSize = band.size;

            // Remove from previous holder
            if (gameState.giantTokenHolder && gameState.giantTokenHolder !== player.id) {
                stateChanges.players = gameState.players.map(p => {
                    if (p.id === gameState.giantTokenHolder) {
                        return { ...p, hasGiantToken: false, giantLargestBandSize: 0 };
                    }
                    return p;
                });
            }

            playerChanges.hasGiantToken = true;
            playerChanges.giantLargestBandSize = band.size;

            events.push({
                type: 'ability_triggered',
                playerId: player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: isFirstClaim ? 'Claimed Giant token' : 'Stole Giant token',
                    bandSize: band.size,
                    previousHolder: gameState.giantTokenHolder,
                },
                timestamp: Date.now(),
            });
        }

        return { stateChanges, playerChanges, events };
    }

    scoringModification(player: PlayerState, _state: GameState): ScoringModification {
        if (!player.hasGiantToken) return {};
        const size = Math.min(player.giantLargestBandSize, 6);
        return {
            bonusGlory: GIANT_GLORY_TABLE[size] || 0,
            source: 'giant_token',
        };
    }
}
