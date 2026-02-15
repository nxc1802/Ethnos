#!/usr/bin/env ts-node

import * as readline from 'readline';
import { GameEngine } from './GameEngine';
import {
    GameState, GamePhase, PlayerState, AllyCard, Band,
    TurnAction, RecruitSource, PlayBandAction,
    Color, Tribe, isAllyCard,
} from './types';
import { isValidBand, findValidLeaders } from './BandValidator';
import { canPlaceControl } from './ControlManager';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

function ask(question: string): Promise<string> {
    return new Promise(resolve => {
        rl.question(question, answer => resolve(answer.trim()));
    });
}

function clearScreen(): void {
    console.clear();
}

// ============================================================
// Display Helpers
// ============================================================

function displayGameHeader(state: GameState): void {
    console.log('╔══════════════════════════════════════════════╗');
    console.log(`║  ⚔️  ETHNOS ONLINE — Age ${state.currentAge}/${state.totalAges}  Turn ${state.turnNumber}`.padEnd(47) + '║');
    console.log('╚══════════════════════════════════════════════╝');
    console.log();
}

function displayKingdoms(state: GameState): void {
    console.log('🗺️  KINGDOMS:');
    console.log('─'.repeat(70));
    for (const kingdom of state.kingdoms) {
        const tokens = state.players.map(p => {
            const count = p.controlTokensByKingdom[kingdom.color] || 0;
            return count > 0 ? `${p.name}:${count}` : '';
        }).filter(Boolean).join(', ');

        const gloryStr = kingdom.gloryTokens.slice(0, state.totalAges).map((g, i) =>
            i < state.currentAge ? `[${g}✓]` : `[${g}]`
        ).join(' ');

        console.log(`  ${colorIcon(kingdom.color)} ${kingdom.name.padEnd(20)} Glory: ${gloryStr}  ${tokens ? `| Control: ${tokens}` : ''}`);
    }
    console.log();
}

function displayScores(state: GameState): void {
    console.log('🏆 SCORES:');
    console.log('─'.repeat(50));
    const sorted = [...state.players].sort((a, b) => b.gloryPoints - a.gloryPoints);
    for (const p of sorted) {
        const indicator = state.turnOrder[state.currentPlayerIndex] === p.id ? ' ◀ YOUR TURN' : '';
        console.log(`  ${p.name.padEnd(15)} ${String(p.gloryPoints).padStart(4)} Glory | Hand: ${p.handSize} cards${indicator}`);
    }
    console.log();
}

function displayMarket(state: GameState): void {
    if (state.market.length === 0) {
        console.log('🏪 MARKET: (empty)');
    } else {
        console.log(`🏪 MARKET (${state.market.length} cards):`);
        state.market.forEach((card, i) => {
            console.log(`  [${i}] ${tribeIcon(card.tribe)} ${card.tribe} ${colorIcon(card.color)} ${card.color}`);
        });
    }
    console.log();
}

function displayHand(player: PlayerState): void {
    console.log(`🃏 YOUR HAND (${player.hand.length} cards):`);
    console.log('─'.repeat(50));
    player.hand.forEach((card, i) => {
        console.log(`  [${i}] ${tribeIcon(card.tribe)} ${card.tribe.padEnd(10)} ${colorIcon(card.color)} ${card.color}`);
    });
    console.log();
}

function displayPlayedBands(player: PlayerState, age: number): void {
    const bands = player.playedBands.filter(b => b.age === age);
    if (bands.length === 0) return;

    console.log(`📜 YOUR BANDS THIS AGE:`);
    for (const band of bands) {
        const cardsStr = band.cards.map(c => `${c.tribe}/${c.color}`).join(', ');
        console.log(`  Band of ${band.size} (Leader: ${band.leaderTribe}/${band.leaderColor}): ${cardsStr}`);
    }
    console.log();
}

function displayDeckInfo(state: GameState): void {
    console.log(`📚 Deck: ${state.deck.length} cards | 🐉 Dragons: ${state.dragonCardsRevealed}/${state.dragonThreshold}`);
    console.log();
}

function colorIcon(color: Color | null): string {
    const icons: Record<string, string> = {
        red: '🔴', blue: '🔵', green: '🟢', orange: '🟠', purple: '🟣', gray: '⚪',
    };
    return color ? (icons[color] || '⬜') : '⬜';
}

function tribeIcon(tribe: Tribe): string {
    const icons: Record<string, string> = {
        centaur: '🐴', dwarf: '⛏️', elf: '🧝', giant: '🗿',
        halfling: '🍞', merfolk: '🧜', minotaur: '🐂', orc: '👹',
        skeleton: '💀', troll: '🧌', wingfolk: '🦅', wizard: '🧙',
    };
    return icons[tribe] || '❓';
}

// ============================================================
// Main Game Loop
// ============================================================

async function main(): Promise<void> {
    console.log('');
    console.log('  ╔═══════════════════════════════════════╗');
    console.log('  ║       ⚔️  ETHNOS ONLINE — CLI  ⚔️      ║');
    console.log('  ║       Hot-seat Multiplayer Game       ║');
    console.log('  ╚═══════════════════════════════════════╝');
    console.log('');

    // Setup
    const playerCountStr = await ask('Number of players (2-6): ');
    const playerCount = Math.max(2, Math.min(6, parseInt(playerCountStr) || 2));

    const playerNames: string[] = [];
    for (let i = 0; i < playerCount; i++) {
        const name = await ask(`Player ${i + 1} name: `);
        playerNames.push(name || `Player ${i + 1}`);
    }

    const engine = new GameEngine();
    let state = engine.createGame({ playerCount, playerNames });
    const result = engine.startGame(state);
    state = result.newState;

    console.log(`\n🎮 Game started! ${playerCount} players, ${state.totalAges} ages`);
    console.log(`Tribes: ${state.tribesInGame.join(', ')}`);
    await ask('\nPress Enter to begin...');

    // Game loop
    while (state.phase === GamePhase.PLAYING) {
        const currentPlayerId = state.turnOrder[state.currentPlayerIndex];
        const currentPlayer = state.players.find(p => p.id === currentPlayerId)!;

        clearScreen();
        displayGameHeader(state);
        displayKingdoms(state);
        displayScores(state);
        displayDeckInfo(state);
        displayMarket(state);

        console.log(`\n${'═'.repeat(50)}`);
        console.log(`  🎯 ${currentPlayer.name}'s Turn`);
        console.log(`${'═'.repeat(50)}\n`);

        displayHand(currentPlayer);
        displayPlayedBands(currentPlayer, state.currentAge);

        // Action choice
        const validActions = engine.getValidActions(state, currentPlayerId);

        console.log('Available actions:');
        if (validActions.canRecruit) {
            console.log('  [R] Recruit a card (from deck or market)');
        }
        if (validActions.canPlayBand) {
            console.log(`  [B] Play a band (${validActions.bandOptions.length} valid bands)`);
        }
        console.log('');

        const choice = await ask('Choose action (R/B): ');

        try {
            if (choice.toUpperCase() === 'R' && validActions.canRecruit) {
                // Recruit
                let source = RecruitSource.DECK;
                let cardId: string | undefined;

                if (state.market.length > 0) {
                    const recruitChoice = await ask('  From [D]eck or [M]arket? ');
                    if (recruitChoice.toUpperCase() === 'M') {
                        source = RecruitSource.MARKET;
                        const idx = await ask(`  Pick card index (0-${state.market.length - 1}): `);
                        const marketIdx = parseInt(idx);
                        if (marketIdx >= 0 && marketIdx < state.market.length) {
                            cardId = state.market[marketIdx].id;
                        }
                    }
                }

                const actionResult = engine.executeAction(state, currentPlayerId, {
                    type: TurnAction.RECRUIT,
                    source,
                    cardId,
                });
                state = actionResult.newState;

                // Show what happened
                for (const event of actionResult.events) {
                    if (event.type === 'card_recruited') {
                        console.log(`  ✅ Recruited: ${tribeIcon(event.data.tribe as Tribe)} ${event.data.tribe} ${colorIcon(event.data.color as Color)} ${event.data.color}`);
                    } else if (event.type === 'dragon_revealed') {
                        console.log(`  🐉 DRAGON REVEALED! (${event.data.dragonCount}/${event.data.threshold})`);
                    } else if (event.type === 'age_ended') {
                        console.log(`\n  📊 AGE ${event.data.age} ENDED!`);
                        displayAgeScoring(state);
                    }
                }

            } else if (choice.toUpperCase() === 'B' && validActions.canPlayBand) {
                // Play band
                const cardIndicesStr = await ask('  Card indices to play (comma-separated, e.g. 0,1,2): ');
                const cardIndices = cardIndicesStr.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));

                const selectedCards = cardIndices
                    .filter(i => i >= 0 && i < currentPlayer.hand.length)
                    .map(i => currentPlayer.hand[i]);

                if (selectedCards.length === 0 || !isValidBand(selectedCards)) {
                    console.log('  ❌ Invalid band!');
                    await ask('Press Enter...');
                    continue;
                }

                // Choose leader
                const leaders = findValidLeaders(selectedCards);
                console.log('\n  Choose leader:');
                leaders.forEach((l, i) => {
                    console.log(`    [${i}] ${tribeIcon(l.tribe)} ${l.tribe} ${colorIcon(l.color)} ${l.color}`);
                });
                const leaderIdx = parseInt(await ask('  Leader index: '));
                const leader = leaders[Math.max(0, Math.min(leaderIdx, leaders.length - 1))];

                // Build action
                const bandAction: PlayBandAction = {
                    type: TurnAction.PLAY_BAND,
                    cardIds: selectedCards.map(c => c.id),
                    leaderId: leader.id,
                };

                // Handle Elf keep cards
                if (leader.tribe === Tribe.ELF) {
                    const remaining = currentPlayer.hand.filter(c => !selectedCards.some(s => s.id === c.id));
                    if (remaining.length > 0) {
                        const maxKeep = Math.min(selectedCards.length, 3);
                        console.log(`\n  🧝 Elf ability: Keep up to ${maxKeep} cards!`);
                        remaining.forEach((c, i) => {
                            console.log(`    [${i}] ${tribeIcon(c.tribe)} ${c.tribe} ${colorIcon(c.color)} ${c.color}`);
                        });
                        const keepStr = await ask('  Card indices to keep (comma-separated, or Enter to skip): ');
                        if (keepStr) {
                            const keepIndices = keepStr.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
                            bandAction.elfKeepCardIds = keepIndices
                                .filter(i => i >= 0 && i < remaining.length)
                                .slice(0, maxKeep)
                                .map(i => remaining[i].id);
                        }
                    }
                }

                // Handle Wingfolk/Merfolk kingdom choice
                if (leader.tribe === Tribe.WINGFOLK || (leader.tribe === Tribe.MERFOLK && currentPlayer.merfolkTrackLevel >= 1)) {
                    const tempBand: Band = {
                        id: 'temp', playerId: currentPlayerId, cards: selectedCards,
                        leaderId: leader.id, leaderTribe: leader.tribe, leaderColor: leader.color,
                        size: selectedCards.length, age: state.currentAge, timestamp: 0,
                    };
                    const controlCheck = canPlaceControl(state, currentPlayer, tempBand);
                    if (controlCheck.canPlace && controlCheck.targetKingdoms.length > 1) {
                        console.log('\n  Choose target kingdom:');
                        controlCheck.targetKingdoms.forEach((k, i) => {
                            console.log(`    [${i}] ${colorIcon(k)} ${k}`);
                        });
                        const kIdx = parseInt(await ask('  Kingdom index: '));
                        const targetK = controlCheck.targetKingdoms[Math.max(0, Math.min(kIdx, controlCheck.targetKingdoms.length - 1))];
                        if (leader.tribe === Tribe.WINGFOLK) bandAction.wingfolkTargetKingdom = targetK;
                        else bandAction.merfolkTargetKingdom = targetK;
                    }
                }

                const actionResult = engine.executeAction(state, currentPlayerId, bandAction);
                state = actionResult.newState;

                // Show what happened
                for (const event of actionResult.events) {
                    if (event.type === 'band_played') {
                        console.log(`  ✅ Played band of ${event.data.size} (Leader: ${event.data.leaderTribe})`);
                    } else if (event.type === 'ability_triggered') {
                        console.log(`  ✨ ${event.data.ability}: ${event.data.effect}`);
                    } else if (event.type === 'control_placed') {
                        console.log(`  🏰 Control placed in ${colorIcon(event.data.kingdom as Color)} ${event.data.kingdom}`);
                    } else if (event.type === 'cards_discarded') {
                        console.log(`  📤 Discarded ${event.data.count} cards to market${(event.data as any).keptCount > 0 ? `, kept ${(event.data as any).keptCount}` : ''}`);
                    } else if (event.type === 'dragon_revealed') {
                        console.log(`  🐉 DRAGON REVEALED! (${event.data.dragonCount}/${event.data.threshold})`);
                    } else if (event.type === 'age_ended') {
                        console.log(`\n  📊 AGE ${event.data.age} ENDED!`);
                        displayAgeScoring(state);
                    } else if (event.type === 'game_ended') {
                        displayGameOver(state);
                    }
                }

            } else {
                console.log('  Invalid choice.');
            }
        } catch (err: any) {
            console.log(`  ❌ Error: ${err.message}`);
        }

        if (state.phase === GamePhase.GAME_OVER) break;
        await ask('\nPress Enter for next turn...');
    }

    if (state.phase === GamePhase.GAME_OVER) {
        displayGameOver(state);
    }

    rl.close();
}

function displayAgeScoring(state: GameState): void {
    console.log('\n  ╔═══════════════════════════════╗');
    console.log('  ║     📊 AGE SCORING RESULTS     ║');
    console.log('  ╚═══════════════════════════════╝');
    const sorted = [...state.players].sort((a, b) => b.gloryPoints - a.gloryPoints);
    for (const p of sorted) {
        console.log(`  ${p.name.padEnd(15)} Total: ${p.gloryPoints} Glory`);
    }
    console.log();
}

function displayGameOver(state: GameState): void {
    console.log('\n');
    console.log('  ╔═══════════════════════════════════╗');
    console.log('  ║      🏆 GAME OVER — RESULTS 🏆     ║');
    console.log('  ╚═══════════════════════════════════╝');
    const sorted = [...state.players].sort((a, b) => b.gloryPoints - a.gloryPoints);
    sorted.forEach((p, i) => {
        const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '  ';
        console.log(`  ${medal} ${p.name.padEnd(15)} ${p.gloryPoints} Glory | ${p.totalControlTokens} tokens placed`);
    });
    console.log('\n  👑 Winner: ' + sorted[0].name + '!');
    console.log();
}

main().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
