# ⚙️ Rule Engine Specification

> Thiết kế Rule Engine cho Ethnos Online — sử dụng Ability Plugin System để mỗi Tribe là một module độc lập, dễ mở rộng và test.

---

## 1. Architecture Overview

```
┌─────────────────────────────────────────────┐
│              GAME CONTROLLER                 │
│  (Điều phối turn, phase, player actions)     │
└──────────────────┬──────────────────────────┘
                   │
    ┌──────────────▼──────────────┐
    │         RULE ENGINE          │
    │                              │
    │  ┌──────────┐ ┌───────────┐ │
    │  │Validator │ │ Executor  │ │
    │  │(Check    │ │(Apply     │ │
    │  │ legality)│ │ effects)  │ │
    │  └──────────┘ └───────────┘ │
    │                              │
    │  ┌──────────────────────┐   │
    │  │  ABILITY REGISTRY     │   │
    │  │  ┌─────┐ ┌─────┐     │   │
    │  │  │Cent.│ │Dwarf│ ... │   │
    │  │  └─────┘ └─────┘     │   │
    │  └──────────────────────┘   │
    │                              │
    │  ┌──────────────────────┐   │
    │  │  SCORING ENGINE       │   │
    │  │  Kingdom + Band +     │   │
    │  │  Tribe-specific       │   │
    │  └──────────────────────┘   │
    └──────────────────────────────┘
```

---

## 2. Core Interfaces

### 2.1. Rule Engine Interface

```typescript
interface IRuleEngine {
  // Validation
  validateAction(state: GameState, playerId: string, action: PlayerAction): ValidationResult;
  getValidActions(state: GameState, playerId: string): ValidAction[];

  // Execution
  executeAction(state: GameState, playerId: string, action: PlayerAction): ExecutionResult;

  // Scoring
  calculateAgeScoring(state: GameState): ScoringResult;
  calculateFinalScoring(state: GameState): FinalScoringResult;

  // Setup
  setupNewGame(config: GameConfig, playerIds: string[]): GameState;
  setupNewAge(state: GameState): GameState;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

interface ExecutionResult {
  newState: GameState;
  events: GameEvent[];
  followUpRequired?: FollowUpAction;
}
```

### 2.2. Ability Plugin Interface

```typescript
interface ITribeAbility {
  readonly tribe: Tribe;
  readonly name: string;
  readonly description: string;
  readonly triggerPhase: AbilityTriggerPhase;

  // Kiểm tra ability có applicable không
  canActivate(context: AbilityContext): boolean;

  // Thực thi ability
  activate(context: AbilityContext): AbilityResult;

  // Cho scoring-phase abilities (Dwarf, Giant, Orc, Troll)
  onAgeEnd?(context: ScoringContext): ScoringModification;

  // Cho passive abilities (Wizard, Halfling)
  modifyBandValidation?(hand: AllyCard[], currentBand: AllyCard[]): BandValidationOverride;
}

enum AbilityTriggerPhase {
  ON_BAND_PLAYED    = "on_band_played",
  ON_CONTROL_CHECK  = "on_control_check",
  ON_AGE_SCORING    = "on_age_scoring",
  ON_DISCARD        = "on_discard",
  PASSIVE           = "passive",            // Modifies rules (Wizard, Halfling)
}
```

---

## 3. Ability Registry

```typescript
class AbilityRegistry {
  private abilities: Map<Tribe, ITribeAbility> = new Map();

  register(ability: ITribeAbility): void {
    this.abilities.set(ability.tribe, ability);
  }

  get(tribe: Tribe): ITribeAbility | undefined {
    return this.abilities.get(tribe);
  }

  getActiveAbilities(tribesInGame: Tribe[]): ITribeAbility[] {
    return tribesInGame
      .map(t => this.abilities.get(t))
      .filter(Boolean) as ITribeAbility[];
  }
}

// === Registration ===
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
```

---

## 4. Tribe Ability Implementations

### 4.1. Centaur — Extra Band

```typescript
class CentaurAbility implements ITribeAbility {
  readonly tribe = Tribe.CENTAUR;
  readonly name = "Swift Charge";
  readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

  canActivate(ctx: AbilityContext): boolean {
    return ctx.band.leaderTribe === Tribe.CENTAUR;
  }

  activate(ctx: AbilityContext): AbilityResult {
    return {
      events: [{ type: "ability_triggered", data: {
        tribe: Tribe.CENTAUR,
        effect: "Player may play another band immediately"
      }}],
      followUpAction: {
        type: "play_another_band",
        mandatory: false,     // Player CÓ THỂ chọn không chơi thêm
      }
    };
  }
}
```

### 4.2. Dwarf — Scoring Bonus

```typescript
class DwarfAbility implements ITribeAbility {
  readonly tribe = Tribe.DWARF;
  readonly name = "Master Craftsman";
  readonly triggerPhase = AbilityTriggerPhase.ON_AGE_SCORING;

  canActivate(ctx: AbilityContext): boolean {
    return ctx.band.leaderTribe === Tribe.DWARF;
  }

  activate(ctx: AbilityContext): AbilityResult {
    return { events: [] }; // No immediate effect
  }

  onAgeEnd(ctx: ScoringContext): ScoringModification {
    // Mỗi band có Dwarf leader → +1 effective size
    const dwarfBands = ctx.player.playedBands
      .filter(b => b.leaderTribe === Tribe.DWARF);

    return {
      bandSizeModifiers: dwarfBands.map(b => ({
        bandId: b.id,
        modifier: +1,
      })),
    };
  }
}
```

### 4.3. Elf — Keep Cards

```typescript
class ElfAbility implements ITribeAbility {
  readonly tribe = Tribe.ELF;
  readonly name = "Ancient Wisdom";
  readonly triggerPhase = AbilityTriggerPhase.ON_DISCARD;

  canActivate(ctx: AbilityContext): boolean {
    return ctx.band.leaderTribe === Tribe.ELF;
  }

  activate(ctx: AbilityContext): AbilityResult {
    const elfCount = ctx.band.cards.filter(c => c.tribe === Tribe.ELF).length;
    return {
      events: [{ type: "ability_triggered", data: {
        effect: `Player may keep ${elfCount} card(s) from hand`
      }}],
      followUpAction: {
        type: "choose_cards_to_keep",
        count: elfCount,
      }
    };
  }
}
```

### 4.4. Giant — Largest Band Token

```typescript
class GiantAbility implements ITribeAbility {
  readonly tribe = Tribe.GIANT;
  readonly name = "Overwhelming Force";
  readonly triggerPhase = AbilityTriggerPhase.ON_BAND_PLAYED;

  canActivate(ctx: AbilityContext): boolean {
    return ctx.band.leaderTribe === Tribe.GIANT;
  }

  activate(ctx: AbilityContext): AbilityResult {
    const events: GameEvent[] = [];

    if (ctx.band.size >= ctx.gameState.giantMaxBandSize) {
      // Cập nhật Giant token holder
      events.push({
        type: "ability_triggered",
        data: {
          effect: "Player claims Giant Token",
          previousHolder: ctx.gameState.giantTokenHolder,
          newHolder: ctx.player.id,
          bandSize: ctx.band.size,
        }
      });

      return {
        events,
        stateChanges: {
          giantTokenHolder: ctx.player.id,
          giantMaxBandSize: ctx.band.size,
        }
      };
    }

    return { events };
  }

  onAgeEnd(ctx: ScoringContext): ScoringModification {
    if (ctx.player.hasGiantToken) {
      const GIANT_GLORY = { 1: 1, 2: 3, 3: 6, 4: 10, 5: 15, 6: 21 };
      const size = Math.min(ctx.player.giantLargestBandSize, 6);
      return {
        bonusGlory: GIANT_GLORY[size] || 21,
        source: "giant_token",
      };
    }
    return {};
  }
}
```

### 4.5–4.12. Các Tribe Còn Lại (Tóm Tắt Logic)

```typescript
// Halfling: Passive - 24 cards, no color → cannot place control as leader
// Merfolk:  ON_BAND_PLAYED → advance track → can place in ANY kingdom
// Minotaur: ON_CONTROL_CHECK → band size >= (not >) existing tokens
// Orc:      ON_BAND_PLAYED → +1 orc token → score at age end
// Skeleton: ON_BAND_PLAYED → draw 2 cards from deck
// Troll:    ON_BAND_PLAYED → +1 troll token → tiebreaker for kingdoms
// Wingfolk: PASSIVE → leader acts as wild color → any kingdom
// Wizard:   PASSIVE → acts as wild tribe → matches any tribe in band
```

---

## 5. Action Validation Pipeline

```typescript
class ActionValidator {
  validate(state: GameState, playerId: string, action: PlayerAction): ValidationResult {
    const errors: string[] = [];

    // 1. Basic checks
    if (state.phase !== GamePhase.PLAYING) {
      errors.push("Game is not in playing phase");
    }
    if (state.turnOrder[state.currentPlayerIndex] !== playerId) {
      errors.push("Not your turn");
    }

    // 2. Action-specific validation
    if (action.type === "recruit") {
      errors.push(...this.validateRecruit(state, playerId, action));
    } else if (action.type === "play_band") {
      errors.push(...this.validatePlayBand(state, playerId, action));
    }

    return { isValid: errors.length === 0, errors, warnings: [] };
  }

  private validateRecruit(state: GameState, playerId: string, action: RecruitAction): string[] {
    const errors: string[] = [];

    if (action.source === RecruitSource.DECK && state.deck.length === 0) {
      errors.push("Deck is empty");
    }
    if (action.source === RecruitSource.MARKET) {
      if (state.market.length === 0) {
        errors.push("Market is empty");
      }
      if (action.cardId && !state.market.find(c => c.id === action.cardId)) {
        errors.push("Card not found in market");
      }
    }

    return errors;
  }

  private validatePlayBand(state: GameState, playerId: string, action: PlayBandAction): string[] {
    const errors: string[] = [];
    const player = getPlayer(state, playerId);
    const cards = action.cardIds.map(id => player.hand.find(c => c.id === id));

    // Check all cards exist in hand
    if (cards.some(c => !c)) {
      errors.push("Some cards not found in hand");
      return errors;
    }

    // Check band validity: all same tribe OR all same color
    const validCards = cards as AllyCard[];
    const isValidBand = this.isValidBandComposition(validCards, state.tribesInGame);
    if (!isValidBand) {
      errors.push("Invalid band composition");
    }

    // Check leader is in band
    if (!action.cardIds.includes(action.leaderId)) {
      errors.push("Leader must be part of the band");
    }

    return errors;
  }

  private isValidBandComposition(cards: AllyCard[], activeTribes: Tribe[]): boolean {
    if (cards.length === 0) return false;

    // Separate wizards (wild tribe)
    const wizards = cards.filter(c => c.tribe === Tribe.WIZARD);
    const nonWizards = cards.filter(c => c.tribe !== Tribe.WIZARD);

    // Must have at least 1 non-wizard
    if (nonWizards.length === 0) return false;

    // Check: all same tribe (ignoring wizards)?
    const tribes = new Set(nonWizards.map(c => c.tribe));
    if (tribes.size === 1) return true;

    // Check: all same color?
    const colors = nonWizards.filter(c => c.color !== null).map(c => c.color);
    const uniqueColors = new Set(colors);
    if (uniqueColors.size === 1 && colors.length === nonWizards.length) return true;

    return false;
  }
}
```

---

## 6. Action Execution Pipeline

```typescript
class ActionExecutor {
  constructor(private abilityRegistry: AbilityRegistry) {}

  execute(state: GameState, playerId: string, action: PlayerAction): ExecutionResult {
    let newState = deepClone(state);
    const events: GameEvent[] = [];

    if (action.type === "recruit") {
      return this.executeRecruit(newState, playerId, action, events);
    } else {
      return this.executePlayBand(newState, playerId, action, events);
    }
  }

  private executeRecruit(state: GameState, playerId: string,
                         action: RecruitAction, events: GameEvent[]): ExecutionResult {
    const player = getPlayer(state, playerId);

    // 1. Draw card
    let drawnCard: Card;
    if (action.source === RecruitSource.DECK) {
      drawnCard = state.deck.pop()!;
    } else {
      const idx = state.market.findIndex(c => c.id === action.cardId);
      drawnCard = state.market.splice(idx, 1)[0];
    }

    // 2. Check if Dragon
    if (drawnCard.type === CardType.DRAGON) {
      state.dragonCardsRevealed++;
      events.push({ type: "dragon_revealed", data: {
        count: state.dragonCardsRevealed,
        threshold: state.dragonThreshold,
      }});

      // Check age end
      if (state.dragonCardsRevealed >= state.dragonThreshold) {
        return this.triggerAgeEnd(state, events);
      }

      // Draw replacement
      if (state.deck.length > 0) {
        drawnCard = state.deck.pop()!;
        // Recursive check nếu lại dragon
        // (handle bằng loop thay vì recursion trong implementation)
      }
    }

    // 3. Add to hand
    if (drawnCard.type === CardType.ALLY) {
      player.hand.push(drawnCard);
      player.handSize = player.hand.length;
    }

    events.push({ type: "card_recruited", data: {
      playerId,
      source: action.source,
      // Không gửi card details cho opponents!
    }});

    // 4. Advance turn
    this.advanceTurn(state);

    return { newState: state, events };
  }

  private executePlayBand(state: GameState, playerId: string,
                          action: PlayBandAction, events: GameEvent[]): ExecutionResult {
    const player = getPlayer(state, playerId);

    // 1. Extract cards from hand
    const bandCards = action.cardIds.map(id =>
      player.hand.find(c => c.id === id)!
    );
    const leader = bandCards.find(c => c.id === action.leaderId)!;

    // 2. Create band
    const band: Band = {
      id: generateId(),
      playerId,
      cards: bandCards,
      leaderId: leader.id,
      leaderTribe: leader.tribe,
      leaderColor: leader.color,
      size: bandCards.length,
      age: state.currentAge,
      timestamp: Date.now(),
    };

    player.playedBands.push(band);
    events.push({ type: "band_played", data: { band } });

    // 3. Trigger leader ability
    const ability = this.abilityRegistry.get(leader.tribe);
    if (ability && ability.canActivate({ gameState: state, player, band })) {
      const result = ability.activate({ gameState: state, player, band });
      events.push(...result.events);
      Object.assign(state, result.stateChanges || {});
    }

    // 4. Check & place control token
    this.handleControlPlacement(state, player, band, events);

    // 5. Discard remaining hand
    const remainingHand = player.hand.filter(c => !action.cardIds.includes(c.id));
    // Elf ability: keep some cards
    let cardsToKeep: AllyCard[] = [];
    // (elf logic handled via followUpAction)

    state.market.push(...remainingHand);
    player.hand = bandCards.filter(() => false); // Clear hand
    // (actually keep band cards separate — they're in playedBands)
    player.hand = cardsToKeep;
    player.handSize = player.hand.length;

    events.push({ type: "cards_discarded", data: {
      playerId,
      discardCount: remainingHand.length,
    }});

    // 6. Advance turn
    this.advanceTurn(state);

    return { newState: state, events };
  }
}
```

---

## 7. Scoring Engine

```typescript
class ScoringEngine {
  constructor(private abilityRegistry: AbilityRegistry) {}

  scoreAge(state: GameState): ScoringResult {
    const results: PlayerScoring[] = [];

    for (const player of state.players) {
      let totalGlory = 0;
      const breakdown: GloryBreakdown[] = [];

      // 1. Kingdom Glory
      for (const kingdom of state.kingdoms) {
        const glory = this.scoreKingdom(state, kingdom, player);
        if (glory > 0) {
          totalGlory += glory;
          breakdown.push({
            age: state.currentAge,
            source: "kingdom",
            kingdom: kingdom.color,
            points: glory,
            description: `${kingdom.name}: ${glory} Glory`,
          });
        }
      }

      // 2. Band Glory
      const ageBands = player.playedBands.filter(b => b.age === state.currentAge);
      for (const band of ageBands) {
        let effectiveSize = band.size;

        // Dwarf bonus
        if (band.leaderTribe === Tribe.DWARF) {
          effectiveSize += 1;
        }

        const bandGlory = this.getBandGlory(effectiveSize);
        totalGlory += bandGlory;
        breakdown.push({
          age: state.currentAge,
          source: "band",
          bandId: band.id,
          points: bandGlory,
          description: `Band of ${band.size} (${band.leaderTribe}): ${bandGlory} Glory`,
        });
      }

      // 3. Tribe-specific scoring
      totalGlory += this.scoreTribeBonus(state, player, breakdown);

      results.push({ playerId: player.id, totalGlory, breakdown });
    }

    return { results };
  }

  private scoreKingdom(state: GameState, kingdom: Kingdom, player: PlayerState): number {
    // Count tokens per player in this kingdom
    const tokenCounts: { playerId: string; count: number; trolls: number }[] =
      state.players.map(p => ({
        playerId: p.id,
        count: p.controlTokensByKingdom[kingdom.color] || 0,
        trolls: p.trollTokens,
      }));

    // Sort by count DESC, troll tiebreaker
    tokenCounts.sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return b.trolls - a.trolls; // Troll tiebreaker
    });

    // Find player's position
    const position = tokenCounts.findIndex(t => t.playerId === player.id);
    if (position === -1 || tokenCounts[position].count === 0) return 0;

    // Check if player qualifies for glory based on age
    const maxPositions = state.currentAge; // Age 1→1, Age 2→2, Age 3→3
    if (position >= maxPositions) return 0;

    // Handle ties
    const myCount = tokenCounts[position].count;
    const tiedPlayers = tokenCounts.filter(t => t.count === myCount);

    if (tiedPlayers.length > 1) {
      // Sum glory of tied positions, divide equally
      let tiedGlory = 0;
      const startPos = tokenCounts.findIndex(t => t.count === myCount);
      for (let i = startPos; i < startPos + tiedPlayers.length && i < maxPositions; i++) {
        tiedGlory += kingdom.gloryTokens[maxPositions - 1 - i]; // III, II, I
      }
      return Math.floor(tiedGlory / tiedPlayers.length);
    }

    // Token index: position 0 gets highest, etc.
    const tokenIndex = maxPositions - 1 - position;
    return kingdom.gloryTokens[tokenIndex];
  }

  private getBandGlory(size: number): number {
    const table: Record<number, number> = { 1: 0, 2: 1, 3: 3, 4: 6, 5: 10 };
    return table[Math.min(size, 5)] ?? 15;
  }
}
```

---

## 8. Testing Strategy

### Unit Tests (mỗi ability riêng lẻ)
```
- test_centaur_extra_band
- test_dwarf_scoring_bonus
- test_elf_keep_cards
- test_giant_token_transfer
- test_halfling_no_control
- test_merfolk_track_advancement
- test_minotaur_reduced_requirement
- test_orc_token_scoring
- test_skeleton_draw_cards
- test_troll_tiebreaker
- test_wingfolk_wild_color
- test_wizard_wild_tribe
```

### Integration Tests (game flow)
```
- test_full_age_cycle
- test_dragon_age_end_trigger
- test_scoring_with_ties
- test_multi_age_game
- test_edge_case_empty_deck
- test_disconnect_recovery
```

### Fuzz Testing
```
- Random valid actions → verify no crashes
- Simulate 1000 games → verify scoring consistency
```
