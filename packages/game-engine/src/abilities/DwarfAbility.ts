import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
    GameState, PlayerState, ScoringModification,
} from '../types';

/**
 * DWARF — Band counts as +1 size for scoring purposes.
 *
 * Trigger: PASSIVE (scoring modification)
 * Effect: When scoring, Dwarf-led bands are treated as 1 card larger.
 */
export class DwarfAbility implements ITribeAbility {
    readonly tribe = Tribe.DWARF;
    readonly name = 'Stout Resolve';
    readonly description = 'Bands with a Dwarf leader count as one card larger when scoring Glory.';
    readonly triggerPhase = AbilityTriggerPhase.PASSIVE;

    execute(context: AbilityContext): AbilityResult {
        // Passive ability — scoring handled in ScoringEngine directly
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
        const dwarfBands = player.playedBands.filter(
            b => b.leaderTribe === Tribe.DWARF && b.age === state.currentAge
        );
        return {
            bandSizeModifiers: dwarfBands.map(b => ({ bandId: b.id, modifier: 1 })),
            source: 'dwarf_ability',
        };
    }
}
