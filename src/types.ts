export type GameScreen = 'title' | 'setup' | 'playing' | 'gameover';

export type EventEffectType =
  | 'normal'
  | 'move_forward'
  | 'move_back'
  | 'skip_turn'
  | 'roll_again'
  | 'points'
  | 'back_to_start'
  | 'flavor';

export interface TileEventDef {
  id: string;
  name: string;
  description: string;
  effectType: EventEffectType;
  value: number;
  color: string;
  icon: string;
  isBuiltin: boolean;
}

export interface PlayerConfig {
  id: string;
  name: string;
  color: string;
  avatarPreset: string;
  avatarDataUrl: string | null;
}

export interface PlayerRuntime extends PlayerConfig {
  index: number;
  position: number;
  points: number;
  tileBonusPoints: number;
  rankPoints: number;
  rank: number | null;
  skipNextTurn: boolean;
  finished: boolean;
  turnsTaken: number;
  isLateJoiner?: boolean;
}

export type MidGameJoinPositionMode = 'start' | 'tail' | 'average';

export interface GameSettings {
  playerCount: number;
  players: PlayerConfig[];
  tileCount: number;
  exactGoal: boolean;
  equalizeJoinRolls: boolean;
  placementMode: 'random' | 'manual';
  randomEventRatio: number;
  enabledEventIds: string[];
  tileAssignments: Record<number, string>;
}

export interface BoardTileData {
  index: number;
  x: number;
  y: number;
  z: number;
  eventId: string;
}

export type TurnPhase =
  | 'waiting_roll'
  | 'rolling_dice'
  | 'moving'
  | 'event_popup'
  | 'goal_celebration';

export interface BannerState {
  title: string;
  desc: string;
  tone: 'neutral' | 'good' | 'bad' | 'goal';
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    player: {
      index: number;
      name: string;
      position: number;
      points: number;
    } | null;
    turnPhase: TurnPhase;
    tileCount: number;
    playerCount: number;
    finishedCount: number;
    lastRoll: number | null;
    exactGoal: boolean;
    equalizeJoinRolls: boolean;
    remainingCatchUpRolls: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  rollDice?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        clear(): Promise<void>;
        keys(): Promise<string[]>;
        onAutoSave?(
          callback: (reason: string) => Record<string, unknown> | unknown | void | Promise<Record<string, unknown> | unknown | void>,
          options?: { intervalMs?: number; key?: string }
        ): () => void;
      };
      gamepad?: {
        setControls(controls: unknown): void;
      };
      multiplayer?: unknown;
    };
  }
}
