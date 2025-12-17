// Player moods - what state each player is in
export type Mood =
  | 'engaged'      // Actively participating, having fun
  | 'distracted'   // Phone, side conversations
  | 'tired'        // Low energy, yawning
  | 'hangry'       // Needs snacks!
  | 'frustrated'   // Rules dispute, bad rolls
  | 'excited';     // Big moment happening!

// Session phases
export type SessionPhase =
  | 'arriving'     // Players trickling in
  | 'setup'        // Getting sheets, recapping
  | 'roleplay'     // In-character scenes
  | 'combat'       // Tactical encounters
  | 'break'        // Snack/bathroom break
  | 'climax'       // Big dramatic moment
  | 'wrapup';      // Ending the session

// A player at the table
export interface Player {
  id: number;
  name: string;
  characterName: string;
  characterClass: string;

  // Stats (0-100)
  energy: number;
  engagement: number;
  hunger: number;
  mood: Mood;

  // Position at table (for rendering)
  seatPosition: 'top' | 'bottom' | 'left' | 'right';

  // Visual state
  isRolling: boolean;
  isTalking: boolean;
  lastAction: string;
}

// The Game Master (special player)
export interface GameMaster extends Player {
  stress: number;       // GM burnout level
  prepRemaining: number; // How much planned content left
}

// Table state
export interface TableState {
  snacks: {
    pizza: number;      // Slices remaining
    chips: number;      // Bowl fullness 0-100
    drinks: number;     // Cans/bottles available
  };

  dice: {
    lastRoll: number | null;
    roller: string | null;
    diceType: 'd20' | 'd6' | 'd8' | 'd10' | 'd12' | 'd4';
  };

  ambiance: {
    musicPlaying: boolean;
    lightsDimmed: boolean;
    candlesLit: boolean;
  };
}

// Current in-game story state
export interface StoryState {
  currentScene: string;
  tension: number;      // 0-100, how dramatic is the moment
  partyHealth: number;  // Overall party HP percentage
  questProgress: number; // How far through the adventure
}

// Full game state
export interface GameState {
  // Time management
  realTimeElapsed: number;   // Milliseconds
  sessionTimeElapsed: number; // In-game session minutes
  sessionDuration: number;    // Target session length in minutes

  // Participants
  gm: GameMaster;
  players: Player[];

  // Environment
  table: TableState;
  story: StoryState;
  phase: SessionPhase;

  // Meta
  overallVibes: number;  // 0-100, are people having fun?
  willReturnNextWeek: boolean;

  // Events
  currentEvent: GameEvent | null;
  eventLog: GameEvent[];
}

// Random events that can happen
export interface GameEvent {
  id: string;
  type: 'positive' | 'negative' | 'neutral';
  title: string;
  description: string;
  choices?: EventChoice[];
  autoResolve?: boolean;
  duration: number; // How long event lasts in game-minutes
}

export interface EventChoice {
  text: string;
  effect: (state: GameState) => GameState;
}

// Player actions you can take
export type PlayerAction =
  | { type: 'order_pizza' }
  | { type: 'refill_chips' }
  | { type: 'get_drinks' }
  | { type: 'suggest_break' }
  | { type: 'dim_lights' }
  | { type: 'play_music' }
  | { type: 'light_candles' }
  | { type: 'encourage_player'; targetId: number }
  | { type: 'call_for_roll' }
  | { type: 'speed_up_combat' }
  | { type: 'slow_down' };
