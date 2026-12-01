export type CardType =
  | 'exploding_kitten'
  | 'defuse'
  | 'nope'
  | 'attack'
  | 'skip'
  | 'favor'
  | 'shuffle'
  | 'see_the_future'
  | 'cat_taco'
  | 'cat_melon'
  | 'cat_potato'
  | 'cat_rainbow'
  | 'cat_beard';

export interface Card {
  id: string;
  type: CardType;
}

export type CardCategory = 'hazard' | 'defense' | 'action' | 'cat';

export interface CardMeta {
  type: CardType;
  name: string;
  shortDesc: string;
  category: CardCategory;
  accentHex: string;
  badgeText: string;
  isCatCard: boolean;
}

export const CARD_CATALOG: Record<CardType, CardMeta> = {
  exploding_kitten: {
    type: 'exploding_kitten',
    name: 'Mèo Nổ',
    shortDesc: 'Rút trúng là nổ ngay trừ khi có Gỡ Bom!',
    category: 'hazard',
    accentHex: '#DC2626',
    badgeText: 'NGUY HIỂM',
    isCatCard: false,
  },
  defuse: {
    type: 'defuse',
    name: 'Gỡ Bom',
    shortDesc: 'Hóa giải Mèo Nổ và đặt lại vào vị trí bất kỳ trong xấp bài.',
    category: 'defense',
    accentHex: '#059669',
    badgeText: 'CỨU MẠNG',
    isCatCard: false,
  },
  nope: {
    type: 'nope',
    name: 'Chặn Đứng',
    shortDesc: 'Đánh bất kỳ lúc nào để hủy hành động vừa ra (trừ Mèo Nổ & Gỡ Bom).',
    category: 'action',
    accentHex: '#B91C1C',
    badgeText: 'PHẢN ĐÒN',
    isCatCard: false,
  },
  attack: {
    type: 'attack',
    name: 'Tấn Công',
    shortDesc: 'Kết thúc lượt không cần rút bài và ép người kế tiếp rút 2 lượt.',
    category: 'action',
    accentHex: '#D97706',
    badgeText: 'CÔNG KÍCH',
    isCatCard: false,
  },
  skip: {
    type: 'skip',
    name: 'Bỏ Lượt',
    shortDesc: 'Kết thúc ngay 1 lượt hiện tại mà không cần rút bài.',
    category: 'action',
    accentHex: '#2563EB',
    badgeText: 'NÉ LƯỢT',
    isCatCard: false,
  },
  favor: {
    type: 'favor',
    name: 'Xin Xỏ',
    shortDesc: 'Ép 1 người chơi khác chọn 1 lá bài trên tay đưa cho bạn.',
    category: 'action',
    accentHex: '#7C3AED',
    badgeText: 'CHIẾM ĐOẠT',
    isCatCard: false,
  },
  shuffle: {
    type: 'shuffle',
    name: 'Xào Bài',
    shortDesc: 'Trộn ngẫu nhiên toàn bộ xấp bài rút hiện tại.',
    category: 'action',
    accentHex: '#B45309',
    badgeText: 'ĐẢO VẬN',
    isCatCard: false,
  },
  see_the_future: {
    type: 'see_the_future',
    name: 'Tiên Tri',
    shortDesc: 'Lén xem trước 3 lá trên cùng của xấp bài rút.',
    category: 'action',
    accentHex: '#0F766E',
    badgeText: 'THẤU THỊ',
    isCatCard: false,
  },
  cat_taco: {
    type: 'cat_taco',
    name: 'Mèo Taco',
    shortDesc: 'Ghép 2 lá giống nhau để cướp 1 lá ngẫu nhiên từ đối thủ.',
    category: 'cat',
    accentHex: '#CA8A04',
    badgeText: 'BỘ MÈO',
    isCatCard: true,
  },
  cat_melon: {
    type: 'cat_melon',
    name: 'Mèo Dưa Hấu',
    shortDesc: 'Ghép 2 lá giống nhau để cướp 1 lá ngẫu nhiên từ đối thủ.',
    category: 'cat',
    accentHex: '#16A34A',
    badgeText: 'BỘ MÈO',
    isCatCard: true,
  },
  cat_potato: {
    type: 'cat_potato',
    name: 'Mèo Khoai Tây',
    shortDesc: 'Ghép 2 lá giống nhau để cướp 1 lá ngẫu nhiên từ đối thủ.',
    category: 'cat',
    accentHex: '#92400E',
    badgeText: 'BỘ MÈO',
    isCatCard: true,
  },
  cat_rainbow: {
    type: 'cat_rainbow',
    name: 'Mèo Cầu Vồng',
    shortDesc: 'Ghép 2 lá giống nhau để cướp 1 lá ngẫu nhiên từ đối thủ.',
    category: 'cat',
    accentHex: '#E11D48',
    badgeText: 'BỘ MÈO',
    isCatCard: true,
  },
  cat_beard: {
    type: 'cat_beard',
    name: 'Mèo Râu Dê',
    shortDesc: 'Ghép 2 lá giống nhau để cướp 1 lá ngẫu nhiên từ đối thủ.',
    category: 'cat',
    accentHex: '#475569',
    badgeText: 'BỘ MÈO',
    isCatCard: true,
  },
};

export const CARD_SORT_ORDER: Record<CardType, number> = {
  defuse: 1,
  nope: 2,
  attack: 3,
  skip: 4,
  favor: 5,
  see_the_future: 6,
  shuffle: 7,
  cat_taco: 8,
  cat_melon: 9,
  cat_potato: 10,
  cat_rainbow: 11,
  cat_beard: 12,
  exploding_kitten: 13,
};

export function sortCardsByFunction(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => {
    const diff = CARD_SORT_ORDER[a.type] - CARD_SORT_ORDER[b.type];
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

export type RoomStatus = 'LOBBY' | 'PLAYING' | 'GAME_OVER';

export interface PublicPlayer {
  id: string;
  name: string;
  avatarIndex: number;
  cardCount: number;
  alive: boolean;
  connected: boolean;
  isBot: boolean;
  isHost: boolean;
}

export type ComboType = 'single' | 'pair' | 'triple' | 'five_diff';

export type PendingAction =
  | {
      kind: 'reaction_window';
      actionId: string;
      actorId: string;
      actorName: string;
      actionLabel: string;
      targetId?: string;
      targetName?: string;
      cards: Card[];
      comboType: ComboType;
      nopeCount: number;
      lastNoperName?: string;
      expiresAt: number;
      passedPlayerIds: string[];
    }
  | {
      kind: 'defuse_placement';
      playerId: string;
      playerName: string;
      deckSize: number;
      expiresAt: number;
    }
  | {
      kind: 'favor_give';
      actorId: string;
      actorName: string;
      targetId: string;
      targetName: string;
      expiresAt: number;
    }
  | {
      kind: 'three_pair_pick';
      actorId: string;
      actorName: string;
      targetId: string;
      targetName: string;
      expiresAt: number;
    }
  | {
      kind: 'five_combo_pick';
      actorId: string;
      actorName: string;
      availableCards: Card[];
      expiresAt: number;
    };

export interface LogEntry {
  id: string;
  round: number;
  text: string;
  tone: 'neutral' | 'action' | 'danger' | 'success' | 'nope';
  timestamp: number;
}

export interface ClientGameState {
  roomCode: string;
  roomName: string;
  isPrivate: boolean;
  maxPlayers: number;
  status: RoomStatus;
  myPlayerId: string;
  players: PublicPlayer[];
  myHand: Card[];
  discardPile: Card[];
  deckCount: number;
  explodingKittensRemaining: number;
  currentTurnPlayerId: string | null;
  turnsRemaining: number;
  pendingAction: PendingAction | null;
  futurePeekCards: Card[] | null;
  lastEventBanner: {
    id: string;
    text: string;
    tone: 'neutral' | 'action' | 'danger' | 'success' | 'nope';
  } | null;
  logs: LogEntry[];
  currentRound: number;
  winnerId: string | null;
  serverNow: number;
}

export interface RoomSummary {
  code: string;
  name: string;
  playerCount: number;
  maxPlayers: number;
  status: RoomStatus;
}

export type ClientMessage =
  | { type: 'create_room'; playerName: string; roomName?: string; maxPlayers?: number; isPrivate?: boolean }
  | { type: 'join_room'; roomCode: string; playerName: string; sessionToken?: string }
  | { type: 'reconnect_room'; roomCode: string; sessionToken: string }
  | { type: 'leave_room' }
  | { type: 'close_room' }
  | { type: 'update_room_settings'; maxPlayers?: number; isPrivate?: boolean }
  | { type: 'add_bot' }
  | { type: 'remove_player'; targetPlayerId: string }
  | { type: 'start_game' }
  | { type: 'play_cards'; cardIds: string[]; targetPlayerId?: string }
  | { type: 'draw_card' }
  | { type: 'play_nope'; cardId: string }
  | { type: 'pass_reaction' }
  | { type: 'defuse_insert'; index: number }
  | { type: 'favor_select'; cardId: string }
  | { type: 'three_pair_demand'; cardType: CardType }
  | { type: 'five_combo_take'; cardId: string }
  | { type: 'dismiss_future' }
  | { type: 'play_again' };

export type ServerMessage =
  | { type: 'session_assigned'; roomCode: string; playerId: string; sessionToken: string }
  | { type: 'state_sync'; state: ClientGameState }
  | { type: 'error_notice'; message: string }
  | { type: 'room_closed'; reason: string };
