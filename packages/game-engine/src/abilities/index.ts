import { AbilityRegistry } from './AbilityRegistry';
import { BearAbility } from './BearAbility';
import { DeerAbility } from './DeerAbility';
import { DogAbility } from './DogAbility';
import { FoxAbility } from './FoxAbility';
import { HorseAbility } from './HorseAbility';
import { KoiAbility } from './KoiAbility';
import { MerchantAbility } from './MerchantAbility';
import { MonkeyAbility } from './MonkeyAbility';
import { RabbitAbility } from './RabbitAbility';
import { RavenAbility } from './RavenAbility';
import { RedPandaAbility } from './RedPandaAbility';
import { TigerAbility } from './TigerAbility';

export { AbilityRegistry, type ITribeAbility } from './AbilityRegistry';
export { BearAbility } from './BearAbility';
export { DeerAbility } from './DeerAbility';
export { DogAbility } from './DogAbility';
export { FoxAbility } from './FoxAbility';
export { HorseAbility } from './HorseAbility';
export { KoiAbility } from './KoiAbility';
export { MerchantAbility } from './MerchantAbility';
export { MonkeyAbility } from './MonkeyAbility';
export { RabbitAbility } from './RabbitAbility';
export { RavenAbility } from './RavenAbility';
export { RedPandaAbility } from './RedPandaAbility';
export { TigerAbility } from './TigerAbility';

/**
 * Create a new AbilityRegistry with all 12 clan abilities registered (V2).
 */
export function createDefaultRegistry(): AbilityRegistry {
    const registry = new AbilityRegistry();

    registry.register(new BearAbility());
    registry.register(new DeerAbility());
    registry.register(new DogAbility());
    registry.register(new FoxAbility());
    registry.register(new HorseAbility());
    registry.register(new KoiAbility());
    registry.register(new MerchantAbility());
    registry.register(new MonkeyAbility());
    registry.register(new RabbitAbility());
    registry.register(new RavenAbility());
    registry.register(new RedPandaAbility());
    registry.register(new TigerAbility());

    return registry;
}
