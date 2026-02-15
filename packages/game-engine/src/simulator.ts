#!/usr/bin/env ts-node

import { GameEngine } from './GameEngine';
import {
    GameState, GamePhase, TurnAction, RecruitSource,
    PlayBandAction, Tribe,
} from './types';
import { findAllValidBands, findValidLeaders } from './BandValidator';

/**
 * Simulate a single game with random valid moves.
 * Returns the final game state.
 */
export function simulateGame(playerCount: number = 3, tribes?: Tribe[]): {
    state: GameState;
    turns: number;
    errors: string[];
} {
    const engine = new GameEngine();
    let state: GameState;
    const errors: string[] = [];

    try {
        state = engine.createGame({ playerCount, tribesInGame: tribes });
        const startResult = engine.startGame(state);
        state = startResult.newState;
    } catch (err: any) {
        return { state: null as any, turns: 0, errors: [`Init error: ${err.message}`] };
    }

    let turns = 0;
    const maxTurns = 2000; // Safety cap (6-player games can be long)

    while (state.phase === GamePhase.PLAYING && turns < maxTurns) {
        const currentPlayerId = state.turnOrder[state.currentPlayerIndex];
        const player = state.players.find(p => p.id === currentPlayerId)!;
        const validActions = engine.getValidActions(state, currentPlayerId);

        try {
            if (validActions.canPlayBand && Math.random() < 0.65 && player.hand.length >= 2) {
                // 65% chance to play a band if possible (playing bands discards hand, draining cards faster)
                const bands = findAllValidBands(player.hand);
                if (bands.length > 0) {
                    const chosenBand = bands[Math.floor(Math.random() * bands.length)];
                    const leaders = findValidLeaders(chosenBand);
                    const leader = leaders[Math.floor(Math.random() * leaders.length)];

                    const action: PlayBandAction = {
                        type: TurnAction.PLAY_BAND,
                        cardIds: chosenBand.map(c => c.id),
                        leaderId: leader.id,
                    };

                    const result = engine.executeAction(state, currentPlayerId, action);
                    state = result.newState;
                } else {
                    // Fallback: recruit
                    state = doRandomRecruit(engine, state, currentPlayerId, validActions);
                }
            } else if (validActions.canRecruit) {
                state = doRandomRecruit(engine, state, currentPlayerId, validActions);
            } else {
                // No valid actions — shouldn't happen, break
                errors.push(`No valid actions for player ${currentPlayerId} on turn ${turns}`);
                break;
            }
        } catch (err: any) {
            errors.push(`Turn ${turns} error: ${err.message}`);
            break;
        }

        turns++;
    }

    if (turns >= maxTurns) {
        errors.push(`Game exceeded max turns (${maxTurns})`);
    }

    return { state, turns, errors };
}

function doRandomRecruit(
    engine: GameEngine,
    state: GameState,
    playerId: string,
    validActions: { recruitOptions: { source: RecruitSource; cardId?: string }[] },
): GameState {
    const options = validActions.recruitOptions;
    const option = options[Math.floor(Math.random() * options.length)];

    const result = engine.executeAction(state, playerId, {
        type: TurnAction.RECRUIT,
        source: option.source,
        cardId: option.cardId,
    });

    return result.newState;
}

/**
 * Run multiple simulated games and report statistics.
 */
export function simulateMany(count: number, playerCount: number = 3): {
    totalGames: number;
    completedGames: number;
    failedGames: number;
    avgTurns: number;
    avgScores: number[];
    errors: string[];
} {
    let completedGames = 0;
    let failedGames = 0;
    let totalTurns = 0;
    const allScores: number[][] = [];
    const allErrors: string[] = [];

    for (let i = 0; i < count; i++) {
        const result = simulateGame(playerCount);

        if (result.errors.length > 0) {
            failedGames++;
            allErrors.push(...result.errors.map(e => `Game ${i}: ${e}`));
        } else if (result.state?.phase === GamePhase.GAME_OVER) {
            completedGames++;
            totalTurns += result.turns;
            allScores.push(
                result.state.players.map(p => p.gloryPoints).sort((a, b) => b - a)
            );
        } else {
            failedGames++;
            allErrors.push(`Game ${i}: Did not complete (phase: ${result.state?.phase})`);
        }
    }

    // Calculate average scores per position
    const avgScores: number[] = [];
    if (allScores.length > 0) {
        const positions = allScores[0].length;
        for (let pos = 0; pos < positions; pos++) {
            const total = allScores.reduce((sum, scores) => sum + (scores[pos] || 0), 0);
            avgScores.push(Math.round(total / allScores.length));
        }
    }

    return {
        totalGames: count,
        completedGames,
        failedGames,
        avgTurns: completedGames > 0 ? Math.round(totalTurns / completedGames) : 0,
        avgScores,
        errors: allErrors.slice(0, 20), // Cap error reporting
    };
}

// ============================================================
// CLI entry point
// ============================================================

if (require.main === module) {
    const args = process.argv.slice(2);
    const gamesArg = args.find(a => a.startsWith('--games='));
    const playersArg = args.find(a => a.startsWith('--players='));

    const games = gamesArg ? parseInt(gamesArg.split('=')[1]) : 100;
    const players = playersArg ? parseInt(playersArg.split('=')[1]) : 3;

    console.log(`\n🎲 Simulating ${games} games with ${players} players...\n`);

    const start = Date.now();
    const result = simulateMany(games, players);
    const elapsed = Date.now() - start;

    console.log('╔══════════════════════════════════════╗');
    console.log('║      📊 SIMULATION RESULTS          ║');
    console.log('╚══════════════════════════════════════╝');
    console.log(`  Total games:     ${result.totalGames}`);
    console.log(`  Completed:       ${result.completedGames} ✅`);
    console.log(`  Failed:          ${result.failedGames} ❌`);
    console.log(`  Avg turns/game:  ${result.avgTurns}`);
    console.log(`  Time elapsed:    ${elapsed}ms (${(elapsed / games).toFixed(1)}ms/game)`);
    console.log();

    if (result.avgScores.length > 0) {
        console.log('  Average scores by position:');
        result.avgScores.forEach((score, i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
            console.log(`    ${medal} ${score} Glory`);
        });
        console.log();
    }

    if (result.errors.length > 0) {
        console.log('  ⚠️ Errors:');
        result.errors.forEach(e => console.log(`    - ${e}`));
        console.log();
    }

    const successRate = ((result.completedGames / result.totalGames) * 100).toFixed(1);
    console.log(`  Success rate: ${successRate}%`);
    console.log();

    process.exit(result.failedGames > 0 ? 1 : 0);
}
