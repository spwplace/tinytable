import type { GameState, GameEvent, SessionPhase, PlayerAction } from './types';
import { updateMoods, calculateVibes } from './state';

// Time conversion: 1 real second = 1 game minute
const REAL_TO_GAME_TIME = 1;

// Simulate one tick of the game
export function tick(state: GameState, deltaMs: number): GameState {
  let newState = { ...state };

  // Update real time
  newState.realTimeElapsed += deltaMs;

  // Update session time (1 second real = 1 minute game time)
  const deltaMinutes = (deltaMs / 1000) * REAL_TO_GAME_TIME;
  newState.sessionTimeElapsed += deltaMinutes;

  // Natural stat decay over time
  newState = tickPlayerStats(newState, deltaMinutes);

  // Update phase based on session progress
  newState = updatePhase(newState);

  // Process random events
  newState = tickEvents(newState, deltaMinutes);

  // Update moods based on stats
  newState = updateMoods(newState);

  // Recalculate overall vibes
  newState.overallVibes = calculateVibes(newState);

  // Check win/lose condition
  newState.willReturnNextWeek = newState.overallVibes > 30;

  return newState;
}

function tickPlayerStats(state: GameState, deltaMinutes: number): GameState {
  const decayRate = deltaMinutes * 0.5; // Stats decay over time

  const players = state.players.map(player => ({
    ...player,
    energy: Math.max(0, player.energy - decayRate * 0.3),
    hunger: Math.min(100, player.hunger + decayRate * 0.4),
    engagement: Math.max(0, Math.min(100, player.engagement + (Math.random() - 0.5) * decayRate)),
  }));

  const gm = {
    ...state.gm,
    energy: Math.max(0, state.gm.energy - decayRate * 0.2),
    hunger: Math.min(100, state.gm.hunger + decayRate * 0.3),
    stress: Math.min(100, state.gm.stress + decayRate * 0.1),
    prepRemaining: Math.max(0, state.gm.prepRemaining - decayRate * 0.5),
  };

  return { ...state, players, gm };
}

function updatePhase(state: GameState): GameState {
  const progress = state.sessionTimeElapsed / state.sessionDuration;

  let phase: SessionPhase;
  if (progress < 0.05) {
    phase = 'arriving';
  } else if (progress < 0.1) {
    phase = 'setup';
  } else if (progress < 0.4) {
    phase = Math.random() > 0.5 ? 'roleplay' : 'combat';
  } else if (progress < 0.45) {
    phase = 'break';
  } else if (progress < 0.85) {
    phase = Math.random() > 0.5 ? 'roleplay' : 'combat';
  } else if (progress < 0.95) {
    phase = 'climax';
  } else {
    phase = 'wrapup';
  }

  // Update story tension based on phase
  let tension = state.story.tension;
  if (phase === 'combat') tension = Math.min(100, tension + 1);
  if (phase === 'climax') tension = Math.min(100, tension + 2);
  if (phase === 'break') tension = Math.max(0, tension - 5);
  if (phase === 'roleplay') tension += Math.random() > 0.5 ? 0.5 : -0.5;

  return {
    ...state,
    phase,
    story: { ...state.story, tension, questProgress: progress * 100 },
  };
}

// Random events
const EVENTS: GameEvent[] = [
  {
    id: 'nat20',
    type: 'positive',
    title: 'Natural 20!',
    description: 'Someone rolled a natural 20! The table erupts in cheers.',
    autoResolve: true,
    duration: 0.5,
  },
  {
    id: 'nat1',
    type: 'negative',
    title: 'Critical Fail',
    description: 'A natural 1... The dice gods are cruel today.',
    autoResolve: true,
    duration: 0.5,
  },
  {
    id: 'phone_distraction',
    type: 'negative',
    title: 'Phone Distraction',
    description: "Someone's phone keeps buzzing. Focus is wavering.",
    autoResolve: true,
    duration: 2,
  },
  {
    id: 'great_roleplay',
    type: 'positive',
    title: 'Amazing Roleplay',
    description: 'An incredible in-character moment! Everyone is captivated.',
    autoResolve: true,
    duration: 1,
  },
  {
    id: 'rules_debate',
    type: 'negative',
    title: 'Rules Lawyer Alert',
    description: "A debate about rules interpretation has broken out...",
    autoResolve: true,
    duration: 3,
  },
  {
    id: 'snack_empty',
    type: 'negative',
    title: 'Snacks Running Low',
    description: 'The chip bowl is looking empty. Hunger is rising.',
    autoResolve: true,
    duration: 0,
  },
  {
    id: 'epic_moment',
    type: 'positive',
    title: 'Epic Story Moment',
    description: 'The GM delivers a perfect dramatic reveal!',
    autoResolve: true,
    duration: 2,
  },
  {
    id: 'bathroom_break',
    type: 'neutral',
    title: 'Bio Break',
    description: 'Someone needs to step away for a moment.',
    autoResolve: true,
    duration: 2,
  },
];

let lastEventTime = 0;
const EVENT_COOLDOWN = 30; // Minimum game-minutes between events

function tickEvents(state: GameState, _deltaMinutes: number): GameState {
  // Don't trigger events too often
  if (state.sessionTimeElapsed - lastEventTime < EVENT_COOLDOWN) {
    return state;
  }

  // Random chance for event
  if (Math.random() > 0.02) {
    return state;
  }

  // Pick a random event
  const event = EVENTS[Math.floor(Math.random() * EVENTS.length)];
  lastEventTime = state.sessionTimeElapsed;

  // Apply event effects
  let newState: GameState = { ...state, currentEvent: event };

  switch (event.id) {
    case 'nat20':
      newState = applyToRandomPlayer(newState, p => ({
        ...p,
        engagement: Math.min(100, p.engagement + 20),
        isRolling: true,
      }));
      newState.table.dice.lastRoll = 20;
      break;

    case 'nat1':
      newState = applyToRandomPlayer(newState, p => ({
        ...p,
        engagement: Math.max(0, p.engagement - 10),
        isRolling: true,
      }));
      newState.table.dice.lastRoll = 1;
      break;

    case 'phone_distraction':
      newState = applyToRandomPlayer(newState, p => ({
        ...p,
        engagement: Math.max(0, p.engagement - 15),
        mood: 'distracted',
      }));
      break;

    case 'great_roleplay':
      newState = applyToRandomPlayer(newState, p => ({
        ...p,
        engagement: Math.min(100, p.engagement + 15),
        isTalking: true,
      }));
      newState.players.forEach(p => {
        p.engagement = Math.min(100, p.engagement + 5);
      });
      break;

    case 'rules_debate':
      newState.gm.stress = Math.min(100, newState.gm.stress + 15);
      newState.players.forEach(p => {
        p.engagement = Math.max(0, p.engagement - 5);
      });
      break;

    case 'snack_empty':
      newState.table.snacks.chips = Math.max(0, newState.table.snacks.chips - 30);
      newState.players.forEach(p => {
        p.hunger = Math.min(100, p.hunger + 10);
      });
      break;

    case 'epic_moment':
      newState.story.tension = Math.min(100, newState.story.tension + 20);
      newState.players.forEach(p => {
        p.engagement = Math.min(100, p.engagement + 10);
      });
      newState.gm.stress = Math.max(0, newState.gm.stress - 10);
      break;
  }

  newState.eventLog = [...state.eventLog, event];

  return newState;
}

function applyToRandomPlayer(
  state: GameState,
  fn: (p: (typeof state.players)[0]) => (typeof state.players)[0]
): GameState {
  const idx = Math.floor(Math.random() * state.players.length);
  const players = [...state.players];
  players[idx] = fn(players[idx]);
  return { ...state, players } as GameState;
}

// Handle player actions
export function applyAction(state: GameState, action: PlayerAction): GameState {
  let newState = { ...state };

  switch (action.type) {
    case 'order_pizza':
      newState.table.snacks.pizza = 8; // Full pizza
      newState.players.forEach(p => {
        p.hunger = Math.max(0, p.hunger - 30);
        p.engagement = Math.min(100, p.engagement + 5);
      });
      newState.gm.hunger = Math.max(0, newState.gm.hunger - 30);
      break;

    case 'refill_chips':
      newState.table.snacks.chips = 100;
      break;

    case 'get_drinks':
      newState.table.snacks.drinks = 8;
      newState.players.forEach(p => {
        p.energy = Math.min(100, p.energy + 10);
      });
      break;

    case 'suggest_break':
      newState.phase = 'break';
      newState.players.forEach(p => {
        p.energy = Math.min(100, p.energy + 20);
      });
      newState.gm.stress = Math.max(0, newState.gm.stress - 15);
      break;

    case 'dim_lights':
      newState.table.ambiance.lightsDimmed = !newState.table.ambiance.lightsDimmed;
      break;

    case 'play_music':
      newState.table.ambiance.musicPlaying = !newState.table.ambiance.musicPlaying;
      break;

    case 'light_candles':
      newState.table.ambiance.candlesLit = !newState.table.ambiance.candlesLit;
      break;

    case 'encourage_player':
      const player = newState.players.find(p => p.id === action.targetId);
      if (player) {
        player.engagement = Math.min(100, player.engagement + 15);
        player.energy = Math.min(100, player.energy + 10);
      }
      break;

    case 'call_for_roll':
      newState.table.dice.lastRoll = Math.floor(Math.random() * 20) + 1;
      newState.story.tension = Math.min(100, newState.story.tension + 5);
      break;

    case 'speed_up_combat':
      newState.gm.stress = Math.min(100, newState.gm.stress + 5);
      newState.story.tension = Math.min(100, newState.story.tension + 10);
      break;

    case 'slow_down':
      newState.gm.stress = Math.max(0, newState.gm.stress - 10);
      newState.story.tension = Math.max(0, newState.story.tension - 10);
      break;
  }

  return newState;
}
