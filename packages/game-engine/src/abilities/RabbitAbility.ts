import { ITribeAbility } from './AbilityRegistry';
import {
    Clan, AbilityTriggerPhase, AbilityContext, AbilityResult,
    GameState, PlayerState, ScoringModification,
} from '../types';

/**
 * RABBIT (V1: Dwarf) — Band counts as +1 size for scoring purposes.
 *
 * Trigger: PASSIVE (scoring modification)
 * Effect: When scoring, Rabbit-led bands are treated as 1 card larger.
 */
export class RabbitAbility implements ITribeAbility {
    readonly tribe = Clan.RABBIT;
    readonly name = 'Lucky Foot';
    readonly description = 'Bands with a Rabbit leader count as one card larger when scoring Glory.';
    readonly triggerPhase = AbilityTriggerPhase.PASSIVE;

    execute(context: AbilityContext): AbilityResult {
        return {
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: 'Band counts as +1 size for scoring',
                },
                timestamp: Date.now(),
            }],
        };
    }

    scoringModification(player: PlayerState, state: GameState): ScoringModification {
        const rabbitBands = player.playedBands.filter(
            b => b.leaderTribe === Clan.RABBIT && b.age === state.currentAge
        );
        return {
            bandSizeModifiers: rabbitBands.map(b => ({ bandId: b.id, modifier: 1 })),
            source: 'rabbit_ability',
        };
    }
}
