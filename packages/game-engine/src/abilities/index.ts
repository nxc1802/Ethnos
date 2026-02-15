import { AbilityRegistry } from './AbilityRegistry';
import { CentaurAbility } from './CentaurAbility';
import { DwarfAbility } from './DwarfAbility';
import { ElfAbility } from './ElfAbility';
import { GiantAbility } from './GiantAbility';
import { HalflingAbility } from './HalflingAbility';
import { MerfolkAbility } from './MerfolkAbility';
import { MinotaurAbility } from './MinotaurAbility';
import { OrcAbility } from './OrcAbility';
import { SkeletonAbility } from './SkeletonAbility';
import { TrollAbility } from './TrollAbility';
import { WingfolkAbility } from './WingfolkAbility';
import { WizardAbility } from './WizardAbility';

export { AbilityRegistry, type ITribeAbility } from './AbilityRegistry';
export { CentaurAbility } from './CentaurAbility';
export { DwarfAbility } from './DwarfAbility';
export { ElfAbility } from './ElfAbility';
export { GiantAbility } from './GiantAbility';
export { HalflingAbility } from './HalflingAbility';
export { MerfolkAbility } from './MerfolkAbility';
export { MinotaurAbility } from './MinotaurAbility';
export { OrcAbility } from './OrcAbility';
export { SkeletonAbility } from './SkeletonAbility';
export { TrollAbility } from './TrollAbility';
export { WingfolkAbility } from './WingfolkAbility';
export { WizardAbility } from './WizardAbility';

/**
 * Create a new AbilityRegistry with all 12 tribe abilities registered.
 */
export function createDefaultRegistry(): AbilityRegistry {
    const registry = new AbilityRegistry();

    registry.register(new CentaurAbility());
    registry.register(new DwarfAbility());
    registry.register(new ElfAbility());
    registry.register(new GiantAbility());
    registry.register(new HalflingAbility());
    registry.register(new MerfolkAbility());
    registry.register(new MinotaurAbility());
    registry.register(new OrcAbility());
    registry.register(new SkeletonAbility());
    registry.register(new TrollAbility());
    registry.register(new WingfolkAbility());
    registry.register(new WizardAbility());

    return registry;
}
