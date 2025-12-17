import type { GameState, Player, GameMaster, Mood } from './types';

// Create a player with default stats
function createPlayer(
  id: number,
  name: string,
  characterName: string,
  characterClass: string,
  seatPosition: Player['seatPosition']
): Player {
  return {
    id,
    name,
    characterName,
    characterClass,
    energy: 80 + Math.random() * 20,
    engagement: 70 + Math.random() * 30,
    hunger: 20 + Math.random() * 20,
    mood: 'engaged',
    seatPosition,
    isRolling: false,
    isTalking: false,
    lastAction: 'settling in',
  };
}

// Create the GM
function createGM(): GameMaster {
  return {
    id: 0,
    name: 'Alex',
    characterName: 'The GM',
    characterClass: 'Narrator',
    energy: 75,
    engagement: 90,
    hunger: 30,
    mood: 'engaged',
    seatPosition: 'top',
    isRolling: false,
    isTalking: true,
    lastAction: 'describing the scene',
    stress: 20,
    prepRemaining: 100,
  };
}

// Initialize the game state
export function createInitialState(): GameState {
  return {
    realTimeElapsed: 0,
    sessionTimeElapsed: 0,
    sessionDuration: 240, // 4 hour session

    gm: createGM(),

    players: [
      createPlayer(1, 'Jordan', 'Thornwick', 'Fighter', 'left'),
      createPlayer(2, 'Sam', 'Elara', 'Wizard', 'bottom'),
      createPlayer(3, 'Riley', 'Bramble', 'Rogue', 'bottom'),
      createPlayer(4, 'Casey', 'Gruk', 'Barbarian', 'right'),
    ],

    table: {
      snacks: {
        pizza: 0,    // No pizza yet
        chips: 80,   // Bowl mostly full
        drinks: 6,   // Everyone has one plus extras
      },
      dice: {
        lastRoll: null,
        roller: null,
        diceType: 'd20',
      },
      ambiance: {
        musicPlaying: false,
        lightsDimmed: false,
        candlesLit: false,
      },
    },

    story: {
      currentScene: 'The party enters the dimly lit tavern...',
      tension: 20,
      partyHealth: 100,
      questProgress: 0,
    },

    phase: 'arriving',
    overallVibes: 75,
    willReturnNextWeek: true,

    currentEvent: null,
    eventLog: [],
  };
}

// Calculate a player's mood based on their stats
export function calculateMood(player: Player): Mood {
  if (player.hunger > 70) return 'hangry';
  if (player.energy < 30) return 'tired';
  if (player.engagement < 40) return 'distracted';
  if (player.engagement > 85) return 'excited';
  return 'engaged';
}

// Update player moods based on current stats
export function updateMoods(state: GameState): GameState {
  return {
    ...state,
    players: state.players.map(p => ({
      ...p,
      mood: calculateMood(p),
    })),
    gm: {
      ...state.gm,
      mood: state.gm.stress > 70 ? 'frustrated' : calculateMood(state.gm),
    },
  };
}

// Calculate overall vibes from all player states
export function calculateVibes(state: GameState): number {
  const allPlayers = [state.gm, ...state.players];

  const avgEngagement = allPlayers.reduce((sum, p) => sum + p.engagement, 0) / allPlayers.length;
  const avgEnergy = allPlayers.reduce((sum, p) => sum + p.energy, 0) / allPlayers.length;
  const avgHunger = allPlayers.reduce((sum, p) => sum + p.hunger, 0) / allPlayers.length;

  // Good vibes = high engagement, decent energy, low hunger
  let vibes = avgEngagement * 0.5 + avgEnergy * 0.3 + (100 - avgHunger) * 0.2;

  // Bonus for ambiance
  if (state.table.ambiance.musicPlaying) vibes += 5;
  if (state.table.ambiance.lightsDimmed) vibes += 3;
  if (state.table.ambiance.candlesLit) vibes += 4;

  // Penalty for stressed GM
  if (state.gm.stress > 60) vibes -= 10;

  return Math.max(0, Math.min(100, vibes));
}
