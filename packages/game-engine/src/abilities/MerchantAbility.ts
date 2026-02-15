import { ITribeAbility } from './AbilityRegistry';
import {
    Clan, AbilityTriggerPhase, AbilityContext, AbilityResult,
} from '../types';

/**
 * MERCHANT (V1: Wizard) — Wild clan; can substitute for any other clan in a band.
 *
 * Trigger: PASSIVE
 * Effect: Merchants can join any clan-based band as a matching member.
 *         This is handled in BandValidator directly.
 *         Merchants MUST match color for color-based bands.
 */
export class MerchantAbility implements ITribeAbility {
    readonly tribe = Clan.MERCHANT;
    readonly name = 'Trade Connections';
    readonly description = 'Merchants are wild and can join any clan-based band. In color-based bands, they must match the color.';
    readonly triggerPhase = AbilityTriggerPhase.PASSIVE;

    execute(context: AbilityContext): AbilityResult {
        return {
            events: [{
                type: 'ability_triggered',
                playerId: context.player.id,
                data: {
                    tribe: this.tribe,
                    ability: this.name,
                    effect: 'Wild clan (passive)',
                },
                timestamp: Date.now(),
            }],
        };
    }
}
