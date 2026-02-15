import { ITribeAbility } from './AbilityRegistry';
import {
    Clan, Color, AbilityTriggerPhase, AbilityContext, AbilityResult,
    GameState, PlayerState, ScoringModification, MONKEY_GLORY_TABLE,
} from '../types';

/**
 * MONKEY (V1: Orc) — Settlement board: place a marker matching leader color.
 *
 * V2 Change: Instead of generic tokens, Monkey places color markers on
 * a settlement board. At age end, player can choose to remove markers
 * to score points based on count removed.
 *
 * Trigger: ON_BAND_PLAYED
 * Effect: Place a settlement marker of leader's color on Monkey Settlement board.
 *         At age end, score points based on number of settlement markers.
 */
export class MonkeyAbility implements ITribeAbility {
    readonly tribe = Clan.MONKEY;
    readonly name = 'Forest Settlement';
    readonly description = 'Place a settlement marker. At age end, score bonus Glory based on settlement marker count.';
    readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

    execute(context: AbilityContext): AbilityResult {
        const leaderColor = context.band.leaderColor;
        const newSettlement = [...context.player.monkeySettlement];
        if (leaderColor) {
            newSettlement.push(leaderColor);
        }

        return {
            playerChanges: {
                monkeySettlement: newSettlement,
            } as Partial<PlayerState>,
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: `Settlement marker placed (${leaderColor}). Total: ${newSettlement.length}`,
                    settlementCount: newSettlement.length,
                    markerColor: leaderColor,
                },
                timestamp: Date.now(),
            }],
        };
    }

    scoringModification(player: PlayerState, _state: GameState): ScoringModification {
        const count = player.monkeySettlement.length;
        if (count === 0) return {};
        const cappedCount = Math.min(count, 5);
        return {
            bonusGlory: MONKEY_GLORY_TABLE[cappedCount] || 0,
            source: 'monkey_settlement',
        };
    }
}
