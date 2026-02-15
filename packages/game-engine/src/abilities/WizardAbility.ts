import { ITribeAbility } from './AbilityRegistry';
import {
    Tribe, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * WIZARD — Wild tribe; can substitute for any other tribe in a band.
 *
 * Trigger: PASSIVE
 * Effect: Wizards can join any tribe-based band as a matching member.
 *         This is handled in BandValidator directly.
 *         Wizards MUST match color for color-based bands.
 */
export class WizardAbility implements ITribeAbility {
    readonly tribe = Tribe.WIZARD;
    readonly name = 'Arcane Versatility';
    readonly description = 'Wizards are wild and can join any tribe-based band. In color-based bands, they must match the color.';
    readonly triggerPhase = AbilityTriggerPhase.PASSIVE;

    execute(context: AbilityContext): AbilityResult {
        // Passive — handled in BandValidator
        return {
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: 'Wild tribe (passive)',
                },
                timestamp: Date.now(),
            }],
        };
    }
}
