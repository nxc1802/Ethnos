import {
    GameState, GameConfig, GamePhase, GameEvent,
    PlayerState, PlayerAction, TurnAction, RecruitSource,
    PlayBandAction, RecruitAction, Band,
    AllyCard, Card, CardType, Color, Clan,
    Kingdom, ValidationResult, ExecutionResult, ValidActions,
    RecruitOption, BandOption,
    PlayerColor, PlayerStatus, ALL_PLAYER_COLORS,
    PLAYER_COUNT_CONFIG, ALL_CLANS, ALL_COLORS,
    KINGDOM_NAMES, GLORY_TOKEN_POOL,
    isAllyCard, isDragonCard,
} from './types';
import { buildDeck, drawCard, shuffle } from './DeckManager';
import { isValidBand, findAllValidBands, findValidLeaders } from './BandValidator';
import { canPlaceControl, placeControlToken } from './ControlManager';
import { scoreAge, applyScoringToState, determineWinner, getFinalRankings } from './ScoringEngine';
import { AbilityRegistry, createDefaultRegistry } from './abilities';
import { AbilityTriggerPhase, AbilityContext } from './types';

function generateId(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

/**
 * Main Game Engine — orchestrates all game logic (V2 Edition).
 *
 * Usage:
 *   const engine = new GameEngine();
 *   let state = engine.createGame({ ... });
 *   state = engine.startGame(state);
 *   // Each turn:
 *   const validActions = engine.getValidActions(state, playerId);
 *   const result = engine.executeAction(state, playerId, action);
 *   state = result.newState;
 */
export class GameEngine {
    private abilityRegistry: AbilityRegistry;

    constructor(registry?: AbilityRegistry) {
        this.abilityRegistry = registry || createDefaultRegistry();
    }

    // ============================================================
    // Game Lifecycle
    // ============================================================

    /**
     * Create a new game with configuration.
     */
    createGame(config: Partial<GameConfig> & { playerCount: number; playerNames?: string[] }): GameState {
        const playerCount = config.playerCount;
        const pcConfig = PLAYER_COUNT_CONFIG[playerCount];
        if (!pcConfig) throw new Error(`Invalid player count: ${playerCount}`);

        // Select clans
        const clans = config.tribesInGame || this.selectRandomClans(pcConfig.tribes);
        if (clans.length < pcConfig.tribes) throw new Error(`Need at least ${pcConfig.tribes} clans`);

        const fullConfig: GameConfig = {
            playerCount,
            tribesInGame: clans,
            dragonCardCount: config.dragonCardCount ?? pcConfig.dragons,
            totalAges: config.totalAges ?? pcConfig.ages,
            turnTimeoutSeconds: config.turnTimeoutSeconds ?? -1,
            recruitmentMode: config.recruitmentMode ?? false,
        };

        // Build kingdoms
        const kingdoms = this.buildKingdoms();

        // Create players
        const playerNames = config.playerNames || Array.from({ length: playerCount }, (_, i) => `Player ${i + 1}`);
        const players = this.createPlayers(playerCount, playerNames);

        const state: GameState = {
            gameId: generateId(),
            phase: GamePhase.SETUP,
            config: fullConfig,
            currentAge: 0,
            totalAges: fullConfig.totalAges,
            currentPlayerIndex: 0,
            turnNumber: 0,
            players,
            turnOrder: players.map(p => p.id),
            deck: [],
            market: [],
            dragonCardsRevealed: 0,
            dragonThreshold: fullConfig.dragonCardCount,
            kingdoms,
            tribesInGame: clans,
            bearTokenHolder: null,
            bearMaxBandSize: 0,
            eventLog: [],
        };

        return state;
    }

    /**
     * Start the game — begin Age 1.
     */
    startGame(state: GameState): ExecutionResult {
        if (state.phase !== GamePhase.SETUP) {
            throw new Error('Game can only be started from SETUP phase');
        }

        const newState = this.startNewAge({ ...state, phase: GamePhase.PLAYING });
        const events: GameEvent[] = [{
            type: 'game_started',
            data: {
                gameId: newState.gameId,
                playerCount: newState.config.playerCount,
                clans: newState.tribesInGame,
                totalAges: newState.totalAges,
            },
            timestamp: Date.now(),
        }];

        return { newState: { ...newState, eventLog: [...newState.eventLog, ...events] }, events };
    }

    /**
     * Start a new age — shuffle deck, deal initial hand, reset age-specific tokens.
     * V2: Koi board persists across ages. Monkey settlement resets. Fox tokens reset.
     */
    private startNewAge(state: GameState): GameState {
        let newState = { ...state };
        newState.currentAge += 1;
        newState.turnNumber = 0;
        newState.dragonCardsRevealed = 0;

        // Build new deck
        newState.deck = buildDeck(newState.config.tribesInGame, newState.config.dragonCardCount);

        // Clear market
        newState.market = [];

        // Reset age-specific player state
        // V2: koiBoardLevel PERSISTS across ages (not reset)
        newState.players = newState.players.map(p => ({
            ...p,
            hand: [],
            handSize: 0,
            // Reset age-specific clan tokens
            monkeySettlement: [], // Monkey resets each age
            foxTokens: [],       // Fox resets each age
            // koiBoardLevel: NOT reset — koi board persists
        }));

        // Bear token resets each age
        newState.bearTokenHolder = null;
        newState.bearMaxBandSize = 0;
        newState.players = newState.players.map(p => ({
            ...p,
            hasBearToken: false,
            bearLargestBandSize: 0,
        }));

        // Deal initial cards (1 per player)
        for (let i = 0; i < newState.players.length; i++) {
            const [card, remainingDeck] = drawCard(newState.deck);
            if (card && isAllyCard(card)) {
                newState.deck = remainingDeck;
                newState.players = newState.players.map((p, idx) =>
                    idx === i ? { ...p, hand: [...p.hand, card], handSize: p.hand.length + 1 } : p
                );
            } else if (card && isDragonCard(card)) {
                // If initial draw is dragon, put it back and draw again
                newState.deck = [...remainingDeck, card]; // Put back
                i--; // Retry
            }
        }

        // V2: If recruitment mode enabled, ensure market has at least 3 cards
        // (At game start market is empty, so nothing to refill yet)

        // Randomize starting player each age
        newState.currentPlayerIndex = 0;

        const ageEvent: GameEvent = {
            type: 'age_started',
            data: { age: newState.currentAge, deckSize: newState.deck.length },
            timestamp: Date.now(),
        };
        newState.eventLog = [...newState.eventLog, ageEvent];

        return newState;
    }

    // ============================================================
    // Action Execution
    // ============================================================

    /**
     * Execute a player action.
     */
    executeAction(state: GameState, playerId: string, action: PlayerAction): ExecutionResult {
        // Validate
        const validation = this.validateAction(state, playerId, action);
        if (!validation.isValid) {
            throw new Error(`Invalid action: ${validation.errors.join(', ')}`);
        }

        let newState = { ...state };
        const events: GameEvent[] = [];

        if (action.type === TurnAction.RECRUIT) {
            const result = this.executeRecruit(newState, playerId, action);
            newState = result.newState;
            events.push(...result.events);

            // V2: Recruitment mode — refill market to 3 from deck after recruit
            if (newState.config.recruitmentMode) {
                newState = this.refillMarket(newState);
            }
        } else if (action.type === TurnAction.PLAY_BAND) {
            const result = this.executePlayBand(newState, playerId, action);
            newState = result.newState;
            events.push(...result.events);

            // V2: Recruitment mode — refill market to 3 from deck after playing band
            if (newState.config.recruitmentMode) {
                newState = this.refillMarket(newState);
            }
        }

        // Check for age end
        if (newState.dragonCardsRevealed >= newState.dragonThreshold) {
            const endResult = this.endAge(newState);
            newState = endResult.newState;
            events.push(...endResult.events);

            // Check if game is over
            if (newState.currentAge >= newState.totalAges) {
                newState.phase = GamePhase.GAME_OVER;
                const winner = determineWinner(newState);
                events.push({
                    type: 'game_ended',
                    data: {
                        winner: winner.id,
                        rankings: getFinalRankings(newState),
                    },
                    timestamp: Date.now(),
                });
            } else {
                // Start next age
                newState = this.startNewAge(newState);
            }
        } else {
            // Advance turn
            newState = this.advanceTurn(newState);
        }

        newState.eventLog = [...newState.eventLog, ...events];
        return { newState, events };
    }

    /**
     * Validate an action before execution.
     */
    validateAction(state: GameState, playerId: string, action: PlayerAction): ValidationResult {
        const errors: string[] = [];

        if (state.phase !== GamePhase.PLAYING) {
            errors.push('Game is not in playing phase');
        }

        const currentPlayerId = state.turnOrder[state.currentPlayerIndex];
        if (currentPlayerId !== playerId) {
            errors.push(`Not your turn. Current player: ${currentPlayerId}`);
        }

        const player = state.players.find(p => p.id === playerId);
        if (!player) {
            errors.push('Player not found');
            return { isValid: false, errors };
        }

        if (action.type === TurnAction.RECRUIT) {
            this.validateRecruit(state, player, action as RecruitAction, errors);
        } else if (action.type === TurnAction.PLAY_BAND) {
            this.validatePlayBand(state, player, action as PlayBandAction, errors);
        } else {
            errors.push('Unknown action type');
        }

        return { isValid: errors.length === 0, errors };
    }

    private validateRecruit(state: GameState, player: PlayerState, action: RecruitAction, errors: string[]): void {
        if (action.source === RecruitSource.DECK) {
            if (state.deck.length === 0) {
                errors.push('Deck is empty');
            }
        } else if (action.source === RecruitSource.MARKET) {
            if (!action.cardId) {
                errors.push('Must specify cardId when recruiting from market');
            } else if (!state.market.find(c => c.id === action.cardId)) {
                errors.push('Card not found in market');
            }
        }
    }

    private validatePlayBand(state: GameState, player: PlayerState, action: PlayBandAction, errors: string[]): void {
        if (!action.cardIds || action.cardIds.length === 0) {
            errors.push('Band must have at least 1 card');
            return;
        }

        // Check all cards are in player's hand
        const bandCards: AllyCard[] = [];
        for (const cardId of action.cardIds) {
            const card = player.hand.find(c => c.id === cardId);
            if (!card) {
                errors.push(`Card ${cardId} not in hand`);
            } else {
                bandCards.push(card);
            }
        }

        if (bandCards.length !== action.cardIds.length) return;

        // Validate band formation
        if (!isValidBand(bandCards)) {
            errors.push('Cards do not form a valid band (must share clan or color)');
        }

        // Validate leader
        if (!action.leaderId) {
            errors.push('Must specify a leader');
        } else if (!action.cardIds.includes(action.leaderId)) {
            errors.push('Leader must be a member of the band');
        }
    }

    // ============================================================
    // Recruit
    // ============================================================

    private executeRecruit(state: GameState, playerId: string, action: RecruitAction): ExecutionResult {
        let newState = { ...state };
        const events: GameEvent[] = [];
        const playerIndex = newState.players.findIndex(p => p.id === playerId);

        if (action.source === RecruitSource.DECK) {
            const [card, remainingDeck] = drawCard(newState.deck);
            newState.deck = remainingDeck;

            if (card) {
                if (isDragonCard(card)) {
                    // Dragon revealed!
                    newState.dragonCardsRevealed += 1;
                    events.push({
                        type: 'dragon_revealed',
                        playerId,
                        data: {
                            dragonCount: newState.dragonCardsRevealed,
                            threshold: newState.dragonThreshold,
                        },
                        timestamp: Date.now(),
                    });
                } else if (isAllyCard(card)) {
                    newState.players = newState.players.map((p, i) => {
                        if (i !== playerIndex) return p;
                        const newHand = [...p.hand, card];
                        return { ...p, hand: newHand, handSize: newHand.length };
                    });

                    events.push({
                        type: 'card_recruited',
                        playerId,
                        data: { source: 'deck', tribe: card.tribe, color: card.color },
                        timestamp: Date.now(),
                    });
                }
            }
        } else if (action.source === RecruitSource.MARKET) {
            const card = newState.market.find(c => c.id === action.cardId);
            if (card) {
                newState.market = newState.market.filter(c => c.id !== action.cardId);
                newState.players = newState.players.map((p, i) => {
                    if (i !== playerIndex) return p;
                    const newHand = [...p.hand, card];
                    return { ...p, hand: newHand, handSize: newHand.length };
                });

                events.push({
                    type: 'card_recruited',
                    playerId,
                    data: { source: 'market', tribe: card.tribe, color: card.color, cardId: card.id },
                    timestamp: Date.now(),
                });
            }
        }

        return { newState, events };
    }

    // ============================================================
    // Play Band
    // ============================================================

    private executePlayBand(state: GameState, playerId: string, action: PlayBandAction): ExecutionResult {
        let newState = { ...state };
        const events: GameEvent[] = [];
        const playerIndex = newState.players.findIndex(p => p.id === playerId);
        const player = newState.players[playerIndex];

        // 1. Extract band cards from hand
        const bandCards = action.cardIds.map(id => player.hand.find(c => c.id === id)!);
        const leader = bandCards.find(c => c.id === action.leaderId)!;
        const remainingHand = player.hand.filter(c => !action.cardIds.includes(c.id));

        // 2. Create band
        const band: Band = {
            id: generateId(),
            playerId,
            cards: bandCards,
            leaderId: leader.id,
            leaderTribe: leader.tribe,
            leaderColor: leader.color,
            size: bandCards.length,
            age: newState.currentAge,
            timestamp: Date.now(),
        };

        events.push({
            type: 'band_played',
            playerId,
            data: {
                bandId: band.id,
                size: band.size,
                leaderTribe: band.leaderTribe,
                leaderColor: band.leaderColor,
                cards: bandCards.map(c => ({ tribe: c.tribe, color: c.color })),
            },
            timestamp: Date.now(),
        });

        // 3. Trigger leader's ability (ON_BAND_PLAYED)
        const abilityEffect = this.triggerAbility(newState, player, band);

        // 4. Apply ability state changes
        let updatedPlayer = {
            ...player,
            playedBands: [...player.playedBands, band],
        };

        if (abilityEffect.playerChanges) {
            updatedPlayer = { ...updatedPlayer, ...abilityEffect.playerChanges };
        }
        if (abilityEffect.stateChanges) {
            newState = { ...newState, ...abilityEffect.stateChanges };
        }
        events.push(...abilityEffect.events);

        // 5. Control placement
        const controlResult = canPlaceControl(newState, updatedPlayer, band);
        if (controlResult.canPlace && controlResult.targetKingdoms.length > 0) {
            // Determine target kingdom
            let targetKingdom: Color;
            if (
                leader.tribe === Clan.DEER && action.deerTargetKingdom &&
                controlResult.targetKingdoms.includes(action.deerTargetKingdom)
            ) {
                targetKingdom = action.deerTargetKingdom;
            } else if (
                leader.tribe === Clan.KOI && action.koiTargetKingdom &&
                controlResult.targetKingdoms.includes(action.koiTargetKingdom)
            ) {
                targetKingdom = action.koiTargetKingdom;
            } else {
                targetKingdom = controlResult.targetKingdoms[0]; // Default: first valid
            }

            const placeResult = placeControlToken(newState, updatedPlayer, targetKingdom);
            newState = placeResult.state;
            updatedPlayer = placeResult.player;

            events.push({
                type: 'control_placed',
                playerId,
                data: { kingdom: targetKingdom, tokens: updatedPlayer.controlTokensByKingdom[targetKingdom] },
                timestamp: Date.now(),
            });
        }

        // 6. Handle Raven ability: draw cards = band size (V1: Skeleton drew 2)
        if (abilityEffect.followUpRequired?.type === 'draw_cards') {
            const drawCount = abilityEffect.followUpRequired.count || 2;
            for (let i = 0; i < drawCount; i++) {
                const [card, remainingDeck] = drawCard(newState.deck);
                newState.deck = remainingDeck;
                if (card && isAllyCard(card)) {
                    remainingHand.push(card);
                } else if (card && isDragonCard(card)) {
                    newState.dragonCardsRevealed += 1;
                    events.push({
                        type: 'dragon_revealed',
                        playerId,
                        data: { dragonCount: newState.dragonCardsRevealed, threshold: newState.dragonThreshold },
                        timestamp: Date.now(),
                    });
                }
            }
        }

        // 7. Discard remaining hand to market (Red Panda / Sage can keep some)
        let keptCards: AllyCard[] = [];
        if (leader.tribe === Clan.RED_PANDA && action.redPandaKeepCardIds && action.redPandaKeepCardIds.length > 0) {
            const maxKeep = Math.min(band.size, 3);
            const keepIds = action.redPandaKeepCardIds.slice(0, maxKeep);
            keptCards = remainingHand.filter(c => keepIds.includes(c.id));
        }

        const discardedCards = remainingHand.filter(c => !keptCards.some(k => k.id === c.id));
        newState.market = [...newState.market, ...discardedCards];

        if (discardedCards.length > 0) {
            events.push({
                type: 'cards_discarded',
                playerId,
                data: {
                    count: discardedCards.length,
                    keptCount: keptCards.length,
                    clans: discardedCards.map(c => c.tribe),
                },
                timestamp: Date.now(),
            });
        }

        // 8. Update player hand
        updatedPlayer = {
            ...updatedPlayer,
            hand: [...keptCards],
            handSize: keptCards.length,
        };

        // 9. Write updated player back to state
        newState.players = newState.players.map(p =>
            p.id === playerId ? updatedPlayer : p
        );

        return { newState, events };
    }

    /**
     * Trigger a clan ability based on the leader's clan.
     */
    private triggerAbility(state: GameState, player: PlayerState, band: Band): {
        stateChanges?: Partial<GameState>;
        playerChanges?: Partial<PlayerState>;
        events: GameEvent[];
        followUpRequired?: { type: string; mandatory: boolean; count?: number };
    } {
        const ability = this.abilityRegistry.get(band.leaderTribe);
        if (!ability || !state.tribesInGame.includes(band.leaderTribe)) {
            return { events: [] };
        }

        // Only trigger if clan is active in this game
        if (ability.triggerPhase === AbilityTriggerPhase.ON_BAND_PLAYED ||
            ability.triggerPhase === AbilityTriggerPhase.ON_CONTROL_CHECK ||
            ability.triggerPhase === AbilityTriggerPhase.ON_DISCARD) {
            const kingdom = band.leaderColor
                ? state.kingdoms.find(k => k.color === band.leaderColor)
                : undefined;

            const context: AbilityContext = {
                gameState: state,
                player,
                band,
                targetKingdom: kingdom,
            };

            const result = ability.execute(context);
            return {
                stateChanges: result.stateChanges as Partial<GameState> | undefined,
                playerChanges: result.playerChanges as Partial<PlayerState> | undefined,
                events: result.events,
                followUpRequired: result.followUpRequired ? {
                    type: result.followUpRequired.type,
                    mandatory: result.followUpRequired.mandatory,
                    count: result.followUpRequired.count,
                } : undefined,
            };
        }

        return { events: [] };
    }

    // ============================================================
    // Turn & Age Management
    // ============================================================

    private advanceTurn(state: GameState): GameState {
        const nextIndex = (state.currentPlayerIndex + 1) % state.players.length;
        return {
            ...state,
            currentPlayerIndex: nextIndex,
            turnNumber: state.turnNumber + 1,
        };
    }

    private endAge(state: GameState): ExecutionResult {
        let newState = { ...state, phase: GamePhase.SCORING };
        const events: GameEvent[] = [];

        // V2: Remove all Dog cards at age end (from hands, market, played bands)
        if (newState.tribesInGame.includes(Clan.DOG)) {
            newState = this.removeDogCards(newState);
        }

        // Score the age
        const scoring = scoreAge(newState);
        newState = applyScoringToState(newState, scoring);

        events.push({
            type: 'age_ended',
            data: {
                age: newState.currentAge,
                scores: scoring.playerScores.map(ps => ({
                    playerId: ps.playerId,
                    ageGlory: ps.totalGlory,
                    totalGlory: newState.players.find(p => p.id === ps.playerId)?.gloryPoints || 0,
                })),
            },
            timestamp: Date.now(),
        });

        events.push({
            type: 'scoring_update',
            data: { scoring: scoring.playerScores },
            timestamp: Date.now(),
        });

        // Reset control tokens for next age
        newState.players = newState.players.map(p => ({
            ...p,
            controlTokensByKingdom: {} as Record<Color, number>,
            totalControlTokens: 0,
        }));

        // Clear kingdom control tokens
        newState.kingdoms = newState.kingdoms.map(k => ({
            ...k,
            controlTokens: [],
        }));

        newState.phase = GamePhase.PLAYING;

        return { newState, events };
    }

    /**
     * V2 Dog ability: Remove all Dog cards from hands, market, and played bands at age end.
     */
    private removeDogCards(state: GameState): GameState {
        let newState = { ...state };

        // Remove from hands
        newState.players = newState.players.map(p => ({
            ...p,
            hand: p.hand.filter(c => c.tribe !== Clan.DOG),
            handSize: p.hand.filter(c => c.tribe !== Clan.DOG).length,
        }));

        // Remove from market
        newState.market = newState.market.filter(c => c.tribe !== Clan.DOG);

        // Note: Played bands with Dog cards still count for scoring this age
        // Dog cards are removed from the game after scoring, so future ages won't have them
        // The deck rebuild handles this naturally

        return newState;
    }

    /**
     * V2 Recruitment mode: Refill market to minimum 3 cards from deck.
     */
    private refillMarket(state: GameState): GameState {
        let newState = { ...state };
        while (newState.market.length < 3 && newState.deck.length > 0) {
            const [card, remainingDeck] = drawCard(newState.deck);
            newState.deck = remainingDeck;
            if (card && isAllyCard(card)) {
                newState.market = [...newState.market, card];
            } else if (card && isDragonCard(card)) {
                // Dragon revealed during market refill
                newState.dragonCardsRevealed += 1;
            }
        }
        return newState;
    }

    // ============================================================
    // Valid Actions Query
    // ============================================================

    /**
     * Get all valid actions for the current player.
     */
    getValidActions(state: GameState, playerId: string): ValidActions {
        const player = state.players.find(p => p.id === playerId);
        if (!player || state.phase !== GamePhase.PLAYING) {
            return { canRecruit: false, recruitOptions: [], canPlayBand: false, bandOptions: [] };
        }

        const isCurrentPlayer = state.turnOrder[state.currentPlayerIndex] === playerId;
        if (!isCurrentPlayer) {
            return { canRecruit: false, recruitOptions: [], canPlayBand: false, bandOptions: [] };
        }

        // Recruit options
        const recruitOptions: RecruitOption[] = [];
        if (state.deck.length > 0) {
            recruitOptions.push({ source: RecruitSource.DECK });
        }
        for (const card of state.market) {
            recruitOptions.push({ source: RecruitSource.MARKET, cardId: card.id });
        }

        // Band options
        const bandOptions: BandOption[] = [];
        if (player.hand.length > 0) {
            const validBands = findAllValidBands(player.hand);
            for (const bandCards of validBands) {
                const leaders = findValidLeaders(bandCards);
                const cardIds = bandCards.map(c => c.id);
                const possibleLeaders = leaders.map(l => l.id);

                // Get target kingdoms for each leader choice
                const allTargetKingdoms = new Set<Color>();
                for (const leaderCard of leaders) {
                    const tempBand: Band = {
                        id: 'temp',
                        playerId,
                        cards: bandCards,
                        leaderId: leaderCard.id,
                        leaderTribe: leaderCard.tribe,
                        leaderColor: leaderCard.color,
                        size: bandCards.length,
                        age: state.currentAge,
                        timestamp: 0,
                    };
                    const result = canPlaceControl(state, player, tempBand);
                    result.targetKingdoms.forEach(k => allTargetKingdoms.add(k));
                }

                bandOptions.push({
                    cardIds,
                    possibleLeaders,
                    targetKingdoms: Array.from(allTargetKingdoms),
                });
            }
        }

        return {
            canRecruit: recruitOptions.length > 0,
            recruitOptions,
            canPlayBand: bandOptions.length > 0,
            bandOptions,
        };
    }

    // ============================================================
    // Player View (filtered state for a specific player)
    // ============================================================

    /**
     * Get a player's view of the game state.
     * Other players' hands are hidden.
     */
    getPlayerView(state: GameState, playerId: string): GameState {
        return {
            ...state,
            deck: [], // Hide deck contents
            players: state.players.map(p => ({
                ...p,
                hand: p.id === playerId ? p.hand : [], // Hide other players' hands
                handSize: p.hand.length, // Show hand size
            })),
        };
    }

    // ============================================================
    // Helpers
    // ============================================================

    private selectRandomClans(count: number): Clan[] {
        const available = shuffle([...ALL_CLANS]);
        return available.slice(0, count);
    }

    private buildKingdoms(): Kingdom[] {
        const tier1 = shuffle([...GLORY_TOKEN_POOL.tier1]);
        const tier2 = shuffle([...GLORY_TOKEN_POOL.tier2]);
        const tier3 = shuffle([...GLORY_TOKEN_POOL.tier3]);

        return ALL_COLORS.map((color, i) => ({
            color,
            name: KINGDOM_NAMES[color],
            gloryTokens: [tier1[i], tier2[i], tier3[i]] as [number, number, number],
            controlTokens: [],
            raccoonBonus: 0,
        }));
    }

    private createPlayers(count: number, names: string[]): PlayerState[] {
        const colors = ALL_PLAYER_COLORS.slice(0, count);

        return Array.from({ length: count }, (_, i) => ({
            id: generateId(),
            name: names[i],
            playerColor: colors[i],
            status: PlayerStatus.CONNECTED,
            hand: [],
            handSize: 0,
            playedBands: [],
            controlTokensByKingdom: {} as Record<Color, number>,
            totalControlTokens: 0,
            maxControlTokens: 12,
            gloryPoints: 0,
            gloryHistory: [],
            // V2 clan-specific states
            koiBoardLevel: 0,
            monkeySettlement: [],
            foxTokens: [],
            hasBearToken: false,
            bearLargestBandSize: 0,
        }));
    }
}
