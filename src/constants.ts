import type { GameSettings, PlayerConfig, TileEventDef } from './types';

export const TOKEN_COLORS: string[] = [
  '#E85D4A', // Coral Red
  '#2BB59B', // Mint Teal
  '#3B82F6', // Sky Blue
  '#F4B41A', // Sunny Gold
  '#9B5DE5', // Lavender Purple
  '#F15BB5', // Berry Pink
  '#00BBF9', // Cyan
  '#65A30D', // Meadow Green
  '#FB8500', // Tangerine
  '#6366F1', // Indigo
  '#EC4899', // Rose
  '#14B8A6', // Emerald
];

export const PRESET_AVATARS: Array<{ id: string; label: string; symbol: string }> = [
  { id: 'star', label: 'スター', symbol: '★' },
  { id: 'crown', label: '王冠', symbol: '♛' },
  { id: 'clover', label: 'クローバー', symbol: '♣' },
  { id: 'heart', label: 'ハート', symbol: '♥' },
  { id: 'diamond', label: 'ダイヤ', symbol: '♦' },
  { id: 'spade', label: 'スペード', symbol: '♠' },
  { id: 'sun', label: '太陽', symbol: '☀' },
  { id: 'moon', label: '月', symbol: '☾' },
  { id: 'music', label: '音符', symbol: '♪' },
  { id: 'flower', label: 'フラワー', symbol: '✿' },
  { id: 'flag', label: 'フラッグ', symbol: '⚑' },
  { id: 'spark', label: 'きらめき', symbol: '✦' },
];

export const BUILTIN_EVENTS: TileEventDef[] = [
  {
    id: 'normal',
    name: '通常マス',
    description: 'ほっと一息。特にイベントはありません。',
    effectType: 'normal',
    value: 0,
    color: '#C9A679',
    icon: '・',
    isBuiltin: true,
  },
  {
    id: 'fwd_2',
    name: '追い風！2マス進む',
    description: '心地よい追い風に乗って2マス前進！',
    effectType: 'move_forward',
    value: 2,
    color: '#60A5FA',
    icon: '+2',
    isBuiltin: true,
  },
  {
    id: 'fwd_3',
    name: 'ダッシュ！3マス進む',
    description: '全速力で駆け抜けて3マス進む！',
    effectType: 'move_forward',
    value: 3,
    color: '#2563EB',
    icon: '+3',
    isBuiltin: true,
  },
  {
    id: 'back_2',
    name: '落とし穴！2マス戻る',
    description: 'あっ！落とし穴にひっかかって2マス戻る…',
    effectType: 'move_back',
    value: 2,
    color: '#F87171',
    icon: '-2',
    isBuiltin: true,
  },
  {
    id: 'back_3',
    name: '迷子！3マス戻る',
    description: '道を間違えてしまった！3マス引き返す。',
    effectType: 'move_back',
    value: 3,
    color: '#DC2626',
    icon: '-3',
    isBuiltin: true,
  },
  {
    id: 'skip_1',
    name: '1回休み',
    description: 'お茶を飲んで一休み。次のターンはお休み！',
    effectType: 'skip_turn',
    value: 1,
    color: '#A78BFA',
    icon: '休',
    isBuiltin: true,
  },
  {
    id: 'roll_again',
    name: 'もう1回サイコロ！',
    description: 'ラッキーチャンス！続けてもう1回振れる！',
    effectType: 'roll_again',
    value: 1,
    color: '#FBBF24',
    icon: '再',
    isBuiltin: true,
  },
  {
    id: 'pts_plus',
    name: 'お宝発見！+150pt',
    description: '宝箱を見つけた！ボーナス150ポイント獲得！',
    effectType: 'points',
    value: 150,
    color: '#34D399',
    icon: '+P',
    isBuiltin: true,
  },
  {
    id: 'pts_minus',
    name: 'いたずら！-100pt',
    description: 'おっと、コインを落として100ポイント減少…',
    effectType: 'points',
    value: -100,
    color: '#FB7185',
    icon: '-P',
    isBuiltin: true,
  },
  {
    id: 'to_start',
    name: '振り出しに戻る！',
    description: 'まさかの大逆転！？スタート地点まで戻る！',
    effectType: 'back_to_start',
    value: 0,
    color: '#9333EA',
    icon: '戻',
    isBuiltin: true,
  },
];

export const DEFAULT_NAMES = [
  'あおい', 'はるき', 'さくら', 'れん',
  'ひなた', 'ゆうと', 'こはる', 'そら',
  'めい', 'りく', 'ゆい', 'かなた',
];

export function createPlayerConfig(index: number, nameOverride?: string): PlayerConfig {
  const color = TOKEN_COLORS[index % TOKEN_COLORS.length];
  const preset = PRESET_AVATARS[index % PRESET_AVATARS.length].id;
  const fallbackName = index < DEFAULT_NAMES.length ? DEFAULT_NAMES[index] : `プレイヤー${index + 1}`;
  return {
    id: `p_${index + 1}_${Math.random().toString(36).slice(2, 6)}`,
    name: nameOverride !== undefined ? nameOverride : fallbackName,
    color,
    avatarPreset: preset,
    avatarDataUrl: null,
  };
}

export function generateRandomAssignments(
  tileCount: number,
  enabledEventIds: string[],
  ratio: number
): Record<number, string> {
  const pool = enabledEventIds.filter((id) => id !== 'normal');
  const assignments: Record<number, string> = {};
  if (pool.length === 0) return assignments;

  // Build weighted pool so harsh "back to start" tiles appear sparingly
  const weighted: string[] = [];
  for (const id of pool) {
    const copies = id === 'to_start' ? 1 : 4;
    for (let c = 0; c < copies; c++) {
      weighted.push(id);
    }
  }

  for (let i = 1; i < tileCount; i++) {
    if (Math.random() < ratio) {
      const pick = weighted[Math.floor(Math.random() * weighted.length)];
      assignments[i] = pick;
    } else {
      assignments[i] = 'normal';
    }
  }
  return assignments;
}

export function createDefaultSettings(): GameSettings {
  const playerCount = 4;
  const players: PlayerConfig[] = [];
  for (let i = 0; i < playerCount; i++) {
    players.push(createPlayerConfig(i));
  }
  const tileCount = 30;
  const enabledEventIds = BUILTIN_EVENTS.filter((e) => e.id !== 'normal').map((e) => e.id);
  return {
    playerCount,
    players,
    tileCount,
    exactGoal: true,
    equalizeJoinRolls: true,
    placementMode: 'random',
    randomEventRatio: 0.45,
    enabledEventIds,
    tileAssignments: generateRandomAssignments(tileCount, enabledEventIds, 0.45),
  };
}
