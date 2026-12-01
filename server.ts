import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import {
  CARD_CATALOG,
  sortCardsByFunction,
  type Card,
  type CardType,
  type ClientGameState,
  type ClientMessage,
  type ComboType,
  type LogEntry,
  type PendingAction,
  type PublicPlayer,
  type RoomStatus,
  type RoomSummary,
  type ServerMessage,
} from './src/shared/types.ts';

interface ServerPlayer {
  id: string;
  name: string;
  sessionToken: string;
  avatarIndex: number;
  hand: Card[];
  alive: boolean;
  connected: boolean;
  isBot: boolean;
  isHost: boolean;
  socket: WebSocket | null;
}

interface InternalReaction {
  kind: 'reaction_window';
  actionId: string;
  actorId: string;
  actorName: string;
  actionLabel: string;
  targetId?: string;
  targetName?: string;
  cards: Card[];
  comboType: ComboType;
  primaryType: CardType;
  nopeCount: number;
  lastNoperName?: string;
  expiresAt: number;
  passedPlayerIds: string[];
}

type InternalPending =
  | InternalReaction
  | {
      kind: 'defuse_placement';
      playerId: string;
      playerName: string;
      explodingCard: Card;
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

interface RoomState {
  code: string;
  name: string;
  isPrivate: boolean;
  maxPlayers: number;
  status: RoomStatus;
  players: ServerPlayer[];
  deck: Card[];
  discardPile: Card[];
  currentTurnIndex: number;
  turnsRemaining: number;
  pending: InternalPending | null;
  pendingTimer: ReturnType<typeof setTimeout> | null;
  botTimer: ReturnType<typeof setTimeout> | null;
  futurePeekByPlayer: Record<string, Card[]>;
  lastEventBanner: ClientGameState['lastEventBanner'];
  logs: LogEntry[];
  roundNumber: number;
  roundVisitedIds: Set<string>;
  winnerId: string | null;
  lastActivityAt: number;
}

const PORT = Number(process.env.PORT) || 3000;
const REACTION_WINDOW_MS = 6500;
const REACTION_WINDOW_SOLO_BOT_MS = 2000;
const REACTION_RESET_MS = 5500;
const CHOICE_TIMEOUT_MS = 16000;
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_NAMES = ['Mèo Máy Alpha', 'Mèo Máy Béo', 'Mèo Máy Ninja', 'Mèo Máy Bơ'];

const rooms = new Map<string, RoomState>();
const socketSession = new WeakMap<WebSocket, { roomCode: string; playerId: string }>();

function uid(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += ROOM_CHARS[crypto.randomInt(0, ROOM_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function sanitizeText(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

function secureShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function sendSocket(ws: WebSocket | null, msg: ServerMessage): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(msg));
  } catch {
    // Ignore closed socket writes
  }
}

function setEventBanner(
  room: RoomState,
  text: string,
  tone: LogEntry['tone'] = 'neutral'
): void {
  room.lastEventBanner = { id: uid('bnr'), text, tone };
}

function addLog(
  room: RoomState,
  text: string,
  tone: LogEntry['tone'] = 'neutral',
  showBanner: boolean = true
): void {
  const id = uid('log');
  room.logs.unshift({ id, round: room.roundNumber, text, tone, timestamp: Date.now() });
  if (room.logs.length > 250) {
    room.logs.length = 250;
  }
  if (showBanner) {
    room.lastEventBanner = { id, text, tone };
  }
}

function clearTimers(room: RoomState): void {
  if (room.pendingTimer) {
    clearTimeout(room.pendingTimer);
    room.pendingTimer = null;
  }
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
}

function toPublicPending(pending: InternalPending | null, deckSize: number): PendingAction | null {
  if (!pending) return null;
  if (pending.kind === 'reaction_window') {
    return {
      kind: 'reaction_window',
      actionId: pending.actionId,
      actorId: pending.actorId,
      actorName: pending.actorName,
      actionLabel: pending.actionLabel,
      targetId: pending.targetId,
      targetName: pending.targetName,
      cards: pending.cards,
      comboType: pending.comboType,
      nopeCount: pending.nopeCount,
      lastNoperName: pending.lastNoperName,
      expiresAt: pending.expiresAt,
      passedPlayerIds: pending.passedPlayerIds,
    };
  }
  if (pending.kind === 'defuse_placement') {
    return {
      kind: 'defuse_placement',
      playerId: pending.playerId,
      playerName: pending.playerName,
      deckSize,
      expiresAt: pending.expiresAt,
    };
  }
  if (pending.kind === 'favor_give') {
    return {
      kind: 'favor_give',
      actorId: pending.actorId,
      actorName: pending.actorName,
      targetId: pending.targetId,
      targetName: pending.targetName,
      expiresAt: pending.expiresAt,
    };
  }
  if (pending.kind === 'three_pair_pick') {
    return {
      kind: 'three_pair_pick',
      actorId: pending.actorId,
      actorName: pending.actorName,
      targetId: pending.targetId,
      targetName: pending.targetName,
      expiresAt: pending.expiresAt,
    };
  }
  return {
    kind: 'five_combo_pick',
    actorId: pending.actorId,
    actorName: pending.actorName,
    availableCards: pending.availableCards,
    expiresAt: pending.expiresAt,
  };
}

function buildClientState(room: RoomState, player: ServerPlayer): ClientGameState {
  const publicPlayers: PublicPlayer[] = room.players.map((p) => ({
    id: p.id,
    name: p.name,
    avatarIndex: p.avatarIndex,
    cardCount: p.hand.length,
    alive: p.alive,
    connected: p.connected,
    isBot: p.isBot,
    isHost: p.isHost,
  }));

  const currentPlayer =
    room.status === 'PLAYING' && room.players[room.currentTurnIndex]
      ? room.players[room.currentTurnIndex]
      : null;

  const explodingRemaining = room.deck.filter((c) => c.type === 'exploding_kitten').length;

  return {
    roomCode: room.code,
    roomName: room.name,
    isPrivate: room.isPrivate,
    maxPlayers: room.maxPlayers,
    status: room.status,
    myPlayerId: player.id,
    players: publicPlayers,
    myHand: sortCardsByFunction(player.hand),
    discardPile: room.discardPile,
    deckCount: room.deck.length,
    explodingKittensRemaining: explodingRemaining,
    currentTurnPlayerId: currentPlayer ? currentPlayer.id : null,
    turnsRemaining: room.turnsRemaining,
    pendingAction: toPublicPending(room.pending, room.deck.length),
    futurePeekCards: room.futurePeekByPlayer[player.id] ?? null,
    lastEventBanner: room.lastEventBanner,
    logs: room.logs.slice(0, 200),
    currentRound: room.roundNumber,
    winnerId: room.winnerId,
    serverNow: Date.now(),
  };
}

function broadcastRoom(room: RoomState): void {
  room.lastActivityAt = Date.now();
  for (const player of room.players) {
    if (!player.isBot && player.socket) {
      sendSocket(player.socket, {
        type: 'state_sync',
        state: buildClientState(room, player),
      });
    }
  }
}

function getAlivePlayers(room: RoomState): ServerPlayer[] {
  return room.players.filter((p) => p.alive);
}

function findNextAliveIndex(room: RoomState, fromIndex: number): number {
  const len = room.players.length;
  for (let offset = 1; offset <= len; offset++) {
    const idx = (fromIndex + offset) % len;
    if (room.players[idx].alive) return idx;
  }
  return fromIndex;
}

function checkWinner(room: RoomState): boolean {
  const alive = getAlivePlayers(room);
  if (alive.length <= 1) {
    clearTimers(room);
    room.pending = null;
    room.status = 'GAME_OVER';
    room.winnerId = alive[0]?.id ?? null;
    if (alive[0]) {
      addLog(room, `${alive[0].name} chiến thắng ván đấu!`, 'success', true);
    }
    broadcastRoom(room);
    return true;
  }
  return false;
}

function advanceTurn(room: RoomState, nextTurns: number = 1): void {
  room.currentTurnIndex = findNextAliveIndex(room, room.currentTurnIndex);
  room.turnsRemaining = nextTurns;
  const nextPlayer = room.players[room.currentTurnIndex];
  if (nextPlayer && nextPlayer.alive) {
    if (room.roundVisitedIds.has(nextPlayer.id)) {
      room.roundNumber += 1;
      room.roundVisitedIds = new Set([nextPlayer.id]);
    } else {
      room.roundVisitedIds.add(nextPlayer.id);
    }
  }
  scheduleBotIfNeeded(room);
}

function buildDeckAndDeal(room: RoomState): void {
  const baseTypes: Array<{ type: CardType; count: number }> = [
    { type: 'nope', count: 5 },
    { type: 'attack', count: 4 },
    { type: 'skip', count: 4 },
    { type: 'favor', count: 4 },
    { type: 'shuffle', count: 4 },
    { type: 'see_the_future', count: 5 },
    { type: 'cat_taco', count: 4 },
    { type: 'cat_melon', count: 4 },
    { type: 'cat_potato', count: 4 },
    { type: 'cat_rainbow', count: 4 },
    { type: 'cat_beard', count: 4 },
  ];

  let deck: Card[] = [];
  for (const item of baseTypes) {
    for (let i = 0; i < item.count; i++) {
      deck.push({ id: uid('card'), type: item.type });
    }
  }
  deck = secureShuffle(deck);

  for (const p of room.players) {
    p.alive = true;
    p.hand = [];
    for (let i = 0; i < 7; i++) {
      const dealt = deck.shift();
      if (dealt) p.hand.push(dealt);
    }
    p.hand.push({ id: uid('card'), type: 'defuse' });
    p.hand = sortCardsByFunction(p.hand);
  }

  const extraDefuses = room.players.length <= 3 ? 2 : 1;
  for (let i = 0; i < extraDefuses; i++) {
    deck.push({ id: uid('card'), type: 'defuse' });
  }

  const kittenCount = Math.max(1, room.players.length - 1);
  for (let i = 0; i < kittenCount; i++) {
    deck.push({ id: uid('card'), type: 'exploding_kitten' });
  }

  room.deck = secureShuffle(deck);
  room.discardPile = [];
  room.futurePeekByPlayer = {};
  room.currentTurnIndex = crypto.randomInt(0, room.players.length);
  room.turnsRemaining = 1;
  room.pending = null;
  room.winnerId = null;
  room.logs = [];
  room.roundNumber = 1;
  const starter = room.players[room.currentTurnIndex];
  room.roundVisitedIds = new Set(starter ? [starter.id] : []);
  room.status = 'PLAYING';
  setEventBanner(room, `Ván đấu bắt đầu! ${starter.name} đi lượt đầu tiên.`, 'action');
}

function schedulePendingTimeout(room: RoomState, ms: number, handler: () => void): void {
  if (room.pendingTimer) {
    clearTimeout(room.pendingTimer);
  }
  room.pendingTimer = setTimeout(() => {
    room.pendingTimer = null;
    handler();
  }, ms);
}

function resolveReactionWindow(room: RoomState): void {
  if (!room.pending || room.pending.kind !== 'reaction_window') return;
  const reaction = room.pending;
  room.pending = null;
  if (room.pendingTimer) {
    clearTimeout(room.pendingTimer);
    room.pendingTimer = null;
  }

  const actor = room.players.find((p) => p.id === reaction.actorId);
  if (!actor || !actor.alive) {
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }

  if (reaction.nopeCount % 2 === 1) {
    addLog(
      room,
      `${actor.name} đánh ${reaction.actionLabel} → bị ${reaction.lastNoperName ?? 'đối thủ'} Chặn Đứng!`,
      'nope',
      true
    );
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }

  const nopeNote = reaction.nopeCount > 0 ? ' (lật kèo Chặn Đứng!)' : '';

  if (reaction.comboType === 'single') {
    const type = reaction.primaryType;
    if (type === 'skip') {
      addLog(room, `${actor.name} dùng Bỏ Lượt${nopeNote}.`, 'action', true);
      room.turnsRemaining -= 1;
      if (room.turnsRemaining <= 0) {
        advanceTurn(room, 1);
      }
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }

    if (type === 'attack') {
      const nextTurns = room.turnsRemaining > 1 ? room.turnsRemaining + 2 : 2;
      const nextIdx = findNextAliveIndex(room, room.currentTurnIndex);
      const victim = room.players[nextIdx];
      addLog(
        room,
        `${actor.name} dùng Tấn Công → ${victim.name} đi ${nextTurns} lượt${nopeNote}.`,
        'danger',
        true
      );
      advanceTurn(room, nextTurns);
      broadcastRoom(room);
      return;
    }

    if (type === 'shuffle') {
      room.deck = secureShuffle(room.deck);
      room.futurePeekByPlayer = {};
      addLog(room, `${actor.name} dùng Xào Bài${nopeNote}.`, 'action', true);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }

    if (type === 'see_the_future') {
      room.futurePeekByPlayer[actor.id] = room.deck.slice(0, 3);
      addLog(room, `${actor.name} dùng Tiên Tri (soi 3 lá đầu)${nopeNote}.`, 'action', true);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }

    if (type === 'favor') {
      const target = room.players.find((p) => p.id === reaction.targetId);
      if (!target || !target.alive || target.hand.length === 0) {
        addLog(room, `${actor.name} dùng Xin Xỏ nhưng mục tiêu hết bài.`, 'neutral', true);
        broadcastRoom(room);
        scheduleBotIfNeeded(room);
        return;
      }
      room.pending = {
        kind: 'favor_give',
        actorId: actor.id,
        actorName: actor.name,
        targetId: target.id,
        targetName: target.name,
        expiresAt: Date.now() + CHOICE_TIMEOUT_MS,
      };
      setEventBanner(room, `${actor.name} Xin Xỏ ${target.name} 1 lá bài!`, 'action');
      schedulePendingTimeout(room, CHOICE_TIMEOUT_MS, () => autoResolveFavor(room));
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }
  } else if (reaction.comboType === 'pair') {
    const target = room.players.find((p) => p.id === reaction.targetId);
    if (!target || !target.alive || target.hand.length === 0) {
      addLog(room, `${actor.name} dùng ${reaction.actionLabel} nhưng mục tiêu hết bài.`, 'neutral', true);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }
    const stealIdx = crypto.randomInt(0, target.hand.length);
    const [stolen] = target.hand.splice(stealIdx, 1);
    actor.hand.push(stolen);
    actor.hand = sortCardsByFunction(actor.hand);
    addLog(
      room,
      `${actor.name} dùng ${reaction.actionLabel} cướp 1 lá từ ${target.name}${nopeNote}.`,
      'action',
      true
    );
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  } else if (reaction.comboType === 'triple') {
    const target = room.players.find((p) => p.id === reaction.targetId);
    if (!target || !target.alive || target.hand.length === 0) {
      addLog(room, `${actor.name} dùng ${reaction.actionLabel} nhưng mục tiêu hết bài.`, 'neutral', true);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }
    room.pending = {
      kind: 'three_pair_pick',
      actorId: actor.id,
      actorName: actor.name,
      targetId: target.id,
      targetName: target.name,
      expiresAt: Date.now() + CHOICE_TIMEOUT_MS,
    };
    setEventBanner(room, `${actor.name} tung ${reaction.actionLabel} nhắm vào ${target.name}!`, 'action');
    schedulePendingTimeout(room, CHOICE_TIMEOUT_MS, () => {
      if (room.pending?.kind === 'three_pair_pick') {
        room.pending = null;
        addLog(room, `${actor.name} dùng Bộ ba nhưng hết giờ chọn.`, 'neutral', true);
        broadcastRoom(room);
        scheduleBotIfNeeded(room);
      }
    });
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  } else if (reaction.comboType === 'five_diff') {
    const playedIds = new Set(reaction.cards.map((c) => c.id));
    const pool = room.discardPile.filter(
      (c) => c.type !== 'exploding_kitten' && !playedIds.has(c.id)
    );
    if (pool.length === 0) {
      addLog(room, `${actor.name} dùng Bộ 5 khác loại nhưng chồng bài bỏ chưa có lá hợp lệ.`, 'neutral', true);
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }
    room.pending = {
      kind: 'five_combo_pick',
      actorId: actor.id,
      actorName: actor.name,
      availableCards: pool,
      expiresAt: Date.now() + CHOICE_TIMEOUT_MS,
    };
    setEventBanner(room, `${actor.name} kích hoạt Bộ 5 khác loại để nhặt bài bỏ!`, 'success');
    schedulePendingTimeout(room, CHOICE_TIMEOUT_MS, () => {
      if (room.pending?.kind === 'five_combo_pick') {
        room.pending = null;
        addLog(room, `${actor.name} dùng Bộ 5 khác loại nhưng hết giờ chọn.`, 'neutral', true);
        broadcastRoom(room);
        scheduleBotIfNeeded(room);
      }
    });
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }

  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function autoResolveFavor(room: RoomState): void {
  if (!room.pending || room.pending.kind !== 'favor_give') return;
  const { actorId, targetId } = room.pending;
  const actor = room.players.find((p) => p.id === actorId);
  const target = room.players.find((p) => p.id === targetId);
  room.pending = null;
  if (actor && target && actor.alive && target.hand.length > 0) {
    const idx = crypto.randomInt(0, target.hand.length);
    const [card] = target.hand.splice(idx, 1);
    actor.hand.push(card);
    addLog(room, `${actor.name} dùng Xin Xỏ lấy 1 lá từ ${target.name}.`, 'action', true);
  }
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function autoResolveDefuse(room: RoomState): void {
  if (!room.pending || room.pending.kind !== 'defuse_placement') return;
  const idx = crypto.randomInt(0, room.deck.length + 1);
  completeDefuseInsert(room, room.pending.playerId, idx);
}

function completeDefuseInsert(room: RoomState, playerId: string, insertIndex: number): void {
  if (!room.pending || room.pending.kind !== 'defuse_placement') return;
  if (room.pending.playerId !== playerId) return;
  if (room.pendingTimer) {
    clearTimeout(room.pendingTimer);
    room.pendingTimer = null;
  }

  const clamped = Math.max(0, Math.min(room.deck.length, Math.floor(insertIndex)));
  const card = room.pending.explodingCard;
  const playerName = room.pending.playerName;
  room.pending = null;
  room.deck.splice(clamped, 0, card);
  room.futurePeekByPlayer = {};

  addLog(room, `SUÝT NỔ! ${playerName} rút phải Mèo Nổ và dùng Gỡ Bom giấu lại xấp bài.`, 'success', true);
  room.turnsRemaining -= 1;
  if (room.turnsRemaining <= 0) {
    advanceTurn(room, 1);
  }
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function handleDrawCard(room: RoomState, player: ServerPlayer): void {
  if (room.status !== 'PLAYING' || room.pending !== null) return;
  const current = room.players[room.currentTurnIndex];
  if (!current || current.id !== player.id || !player.alive) return;

  delete room.futurePeekByPlayer[player.id];

  if (room.deck.length === 0) {
    addLog(room, 'Xấp bài rút đã cạn!', 'neutral', true);
    room.turnsRemaining -= 1;
    if (room.turnsRemaining <= 0) advanceTurn(room, 1);
    broadcastRoom(room);
    return;
  }

  const drawn = room.deck.shift()!;
  if (drawn.type === 'exploding_kitten') {
    const defuseIdx = player.hand.findIndex((c) => c.type === 'defuse');
    if (defuseIdx !== -1) {
      const [defuseCard] = player.hand.splice(defuseIdx, 1);
      room.discardPile.push(defuseCard);
      room.pending = {
        kind: 'defuse_placement',
        playerId: player.id,
        playerName: player.name,
        explodingCard: drawn,
        expiresAt: Date.now() + CHOICE_TIMEOUT_MS,
      };
      setEventBanner(
        room,
        `SUÝT NỔ! ${player.name} rút trúng Mèo Nổ nhưng kịp dùng Gỡ Bom!`,
        'success'
      );
      schedulePendingTimeout(room, CHOICE_TIMEOUT_MS, () => autoResolveDefuse(room));
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
      return;
    }

    player.alive = false;
    room.discardPile.push(...player.hand, drawn);
    player.hand = [];
    addLog(
      room,
      `BÙM! ${player.name} rút phải Mèo Nổ và bị loại!`,
      'danger',
      true
    );
    if (!checkWinner(room)) {
      advanceTurn(room, 1);
      broadcastRoom(room);
    }
    return;
  }

  player.hand.push(drawn);
  player.hand = sortCardsByFunction(player.hand);
  setEventBanner(room, `${player.name} đã rút 1 lá bài an toàn.`, 'neutral');
  room.turnsRemaining -= 1;
  if (room.turnsRemaining <= 0) {
    advanceTurn(room, 1);
  }
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function handlePlayCards(
  room: RoomState,
  player: ServerPlayer,
  cardIds: string[],
  targetPlayerId?: string
): string | null {
  if (room.status !== 'PLAYING' || room.pending !== null) {
    return 'Hiện không thể đánh bài lúc này.';
  }
  const current = room.players[room.currentTurnIndex];
  if (!current || current.id !== player.id || !player.alive) {
    return 'Chưa tới lượt của bạn.';
  }
  if (!Array.isArray(cardIds) || cardIds.length === 0 || cardIds.length > 5) {
    return 'Số lượng lá bài chọn không hợp lệ.';
  }

  const uniqueIds = new Set(cardIds);
  if (uniqueIds.size !== cardIds.length) {
    return 'Phát hiện lá bài trùng lặp.';
  }

  const selected: Card[] = [];
  for (const id of cardIds) {
    const found = player.hand.find((c) => c.id === id);
    if (!found) return 'Bạn không sở hữu lá bài đã chọn.';
    selected.push(found);
  }

  let comboType: ComboType | null = null;
  let actionLabel = '';
  let primaryType: CardType = selected[0].type;

  if (selected.length === 1) {
    const t = selected[0].type;
    if (t === 'exploding_kitten' || t === 'defuse' || t === 'nope' || CARD_CATALOG[t].isCatCard) {
      return 'Lá bài này không thể đánh đơn lẻ lúc này.';
    }
    comboType = 'single';
    actionLabel = CARD_CATALOG[t].name;
  } else if (selected.length === 2) {
    if (selected[0].type !== selected[1].type) {
      return 'Bộ đôi phải gồm 2 lá giống hệt nhau.';
    }
    if (selected[0].type === 'exploding_kitten') return 'Lá không hợp lệ.';
    comboType = 'pair';
    actionLabel = `Bộ đôi ${CARD_CATALOG[selected[0].type].name}`;
  } else if (selected.length === 3) {
    if (!selected.every((c) => c.type === selected[0].type)) {
      return 'Bộ ba phải gồm 3 lá giống hệt nhau.';
    }
    comboType = 'triple';
    actionLabel = `Bộ ba ${CARD_CATALOG[selected[0].type].name}`;
  } else if (selected.length === 5) {
    const distinctTypes = new Set(selected.map((c) => c.type));
    if (distinctTypes.size !== 5) {
      return 'Bộ 5 lá phải gồm 5 loại bài hoàn toàn khác nhau.';
    }
    comboType = 'five_diff';
    actionLabel = 'Bộ 5 lá khác nhau';
  } else {
    return 'Chỉ hỗ trợ đánh 1 lá, bộ 2 giống nhau, bộ 3 giống nhau hoặc bộ 5 khác nhau.';
  }

  const needsTarget =
    (comboType === 'single' && primaryType === 'favor') ||
    comboType === 'pair' ||
    comboType === 'triple';

  let target: ServerPlayer | undefined;
  if (needsTarget) {
    target = room.players.find((p) => p.id === targetPlayerId);
    if (!target || !target.alive || target.id === player.id) {
      return 'Vui lòng chọn 1 đối thủ còn sống hợp lệ.';
    }
    if (target.hand.length === 0) {
      return `${target.name} hiện không có lá bài nào trên tay.`;
    }
  }

  player.hand = player.hand.filter((c) => !uniqueIds.has(c.id));
  room.discardPile.push(...selected);

  const targetSuffix = target ? ` nhắm vào ${target.name}` : '';
  setEventBanner(room, `${player.name} đánh ${actionLabel}${targetSuffix}.`, 'action');

  const otherAliveHumans = room.players.some(
    (p) => p.alive && !p.isBot && p.id !== player.id
  );
  const windowMs = otherAliveHumans ? REACTION_WINDOW_MS : REACTION_WINDOW_SOLO_BOT_MS;

  room.pending = {
    kind: 'reaction_window',
    actionId: uid('act'),
    actorId: player.id,
    actorName: player.name,
    actionLabel,
    targetId: target?.id,
    targetName: target?.name,
    cards: selected,
    comboType,
    primaryType,
    nopeCount: 0,
    expiresAt: Date.now() + windowMs,
    passedPlayerIds: [],
  };

  schedulePendingTimeout(room, windowMs, () => resolveReactionWindow(room));
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return null;
}

function handlePlayNope(room: RoomState, player: ServerPlayer, cardId: string): string | null {
  if (room.status !== 'PLAYING' || !room.pending || room.pending.kind !== 'reaction_window') {
    return 'Không có hành động nào đang chờ để Chặn Đứng.';
  }
  if (!player.alive) return 'Bạn đã bị loại khỏi ván đấu.';
  if (room.pending.nopeCount === 0 && room.pending.actorId === player.id) {
    return 'Hãy đợi đối thủ phản ứng hoặc nhấn Cho qua.';
  }
  const cardIdx = player.hand.findIndex((c) => c.id === cardId && c.type === 'nope');
  if (cardIdx === -1) return 'Bạn không có lá Chặn Đứng trên tay.';

  const [nopeCard] = player.hand.splice(cardIdx, 1);
  room.discardPile.push(nopeCard);
  room.pending.nopeCount += 1;
  room.pending.lastNoperName = player.name;
  room.pending.expiresAt = Date.now() + REACTION_RESET_MS;
  room.pending.passedPlayerIds = [];

  const isCancelled = room.pending.nopeCount % 2 === 1;
  setEventBanner(
    room,
    `${player.name} tung CHẶN ĐỨNG! (${isCancelled ? 'Hành động đang bị hủy' : 'Lật kèo! Hành động được giữ lại'})`,
    'nope'
  );

  schedulePendingTimeout(room, REACTION_RESET_MS, () => resolveReactionWindow(room));
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return null;
}

function scheduleBotIfNeeded(room: RoomState): void {
  if (room.status !== 'PLAYING') return;
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }

  const pending = room.pending;
  if (pending) {
    if (pending.kind === 'defuse_placement') {
      const bot = room.players.find((p) => p.id === pending.playerId && p.isBot);
      if (bot) {
        room.botTimer = setTimeout(() => {
          const insertIdx = crypto.randomInt(0, room.deck.length + 1);
          completeDefuseInsert(room, bot.id, insertIdx);
        }, 850);
      }
      return;
    }

    if (pending.kind === 'favor_give') {
      const bot = room.players.find((p) => p.id === pending.targetId && p.isBot);
      if (bot) {
        room.botTimer = setTimeout(() => autoResolveFavor(room), 850);
      }
      return;
    }

    if (pending.kind === 'three_pair_pick') {
      const bot = room.players.find((p) => p.id === pending.actorId && p.isBot);
      if (bot) {
        room.botTimer = setTimeout(() => {
          if (room.pending?.kind === 'three_pair_pick') {
            handleThreePairDemand(room, bot, 'defuse');
          }
        }, 800);
      }
      return;
    }

    if (pending.kind === 'five_combo_pick') {
      const bot = room.players.find((p) => p.id === pending.actorId && p.isBot);
      if (bot && pending.availableCards.length > 0) {
        room.botTimer = setTimeout(() => {
          if (room.pending?.kind === 'five_combo_pick') {
            handleFiveComboTake(room, bot, pending.availableCards[0].id);
          }
        }, 800);
      }
      return;
    }

    if (pending.kind === 'reaction_window') {
      const botsWithNope = room.players.filter(
        (p) =>
          p.isBot &&
          p.alive &&
          p.id !== pending.actorId &&
          p.hand.some((c) => c.type === 'nope') &&
          !pending.passedPlayerIds.includes(p.id)
      );
      if (botsWithNope.length > 0 && pending.nopeCount === 0) {
        const chosenBot = botsWithNope[0];
        if (crypto.randomInt(0, 100) < 35) {
          room.botTimer = setTimeout(() => {
            const nopeCard = chosenBot.hand.find((c) => c.type === 'nope');
            if (nopeCard && room.pending?.kind === 'reaction_window') {
              handlePlayNope(room, chosenBot, nopeCard.id);
            }
          }, 1100);
        }
      }
      return;
    }
    return;
  }

  const current = room.players[room.currentTurnIndex];
  if (!current || !current.isBot || !current.alive) return;

  room.botTimer = setTimeout(() => {
    if (room.status !== 'PLAYING' || room.pending !== null) return;
    const active = room.players[room.currentTurnIndex];
    if (!active || active.id !== current.id || !active.alive) return;

    const aliveOpponents = room.players.filter(
      (p) => p.alive && p.id !== active.id && p.hand.length > 0
    );

    const riskHigh = room.deck.length <= 6;
    const skipCard = active.hand.find((c) => c.type === 'skip');
    const attackCard = active.hand.find((c) => c.type === 'attack');
    const seeCard = active.hand.find((c) => c.type === 'see_the_future');
    const shuffleCard = active.hand.find((c) => c.type === 'shuffle');
    const favorCard = active.hand.find((c) => c.type === 'favor');

    if ((riskHigh || room.turnsRemaining > 1) && attackCard) {
      handlePlayCards(room, active, [attackCard.id]);
      return;
    }
    if ((riskHigh || room.turnsRemaining > 1) && skipCard) {
      handlePlayCards(room, active, [skipCard.id]);
      return;
    }
    if (seeCard && crypto.randomInt(0, 100) < 40) {
      handlePlayCards(room, active, [seeCard.id]);
      return;
    }
    if (favorCard && aliveOpponents.length > 0 && crypto.randomInt(0, 100) < 35) {
      const victim = aliveOpponents[crypto.randomInt(0, aliveOpponents.length)];
      handlePlayCards(room, active, [favorCard.id], victim.id);
      return;
    }
    if (shuffleCard && riskHigh && crypto.randomInt(0, 100) < 45) {
      handlePlayCards(room, active, [shuffleCard.id]);
      return;
    }

    handleDrawCard(room, active);
  }, 950);
}

function handleThreePairDemand(room: RoomState, player: ServerPlayer, cardType: CardType): string | null {
  if (!room.pending || room.pending.kind !== 'three_pair_pick') return 'Không hợp lệ.';
  if (room.pending.actorId !== player.id) return 'Chưa tới lượt chọn.';
  if (room.pendingTimer) {
    clearTimeout(room.pendingTimer);
    room.pendingTimer = null;
  }

  const pendingThree = room.pending;
  const target = room.players.find((p) => p.id === pendingThree.targetId);
  room.pending = null;
  if (target && target.alive) {
    const idx = target.hand.findIndex((c) => c.type === cardType);
    if (idx !== -1) {
      const [stolen] = target.hand.splice(idx, 1);
      player.hand.push(stolen);
      addLog(
        room,
        `${player.name} dùng Bộ ba cướp được ${CARD_CATALOG[cardType].name} từ ${target.name}!`,
        'success',
        true
      );
    } else {
      addLog(
        room,
        `${player.name} dùng Bộ ba đòi ${CARD_CATALOG[cardType].name} từ ${target.name} nhưng không có.`,
        'neutral',
        true
      );
    }
  }
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return null;
}

function handleFiveComboTake(room: RoomState, player: ServerPlayer, cardId: string): string | null {
  if (!room.pending || room.pending.kind !== 'five_combo_pick') return 'Không hợp lệ.';
  if (room.pending.actorId !== player.id) return 'Chưa tới lượt chọn.';

  const chosen = room.pending.availableCards.find((c) => c.id === cardId);
  if (!chosen) return 'Lá bài không có trong danh sách hợp lệ.';

  const discardIdx = room.discardPile.findIndex((c) => c.id === cardId);
  if (discardIdx === -1) return 'Lá bài không còn trong chồng bài bỏ.';

  if (room.pendingTimer) {
    clearTimeout(room.pendingTimer);
    room.pendingTimer = null;
  }

  const [taken] = room.discardPile.splice(discardIdx, 1);
  player.hand.push(taken);
  room.pending = null;
  addLog(
    room,
    `${player.name} dùng Bộ 5 khác loại nhặt lại ${CARD_CATALOG[taken.type].name}.`,
    'success',
    true
  );
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
  return null;
}

function removePlayerFromLobbyOrDisconnect(room: RoomState, player: ServerPlayer): void {
  if (room.status === 'LOBBY') {
    room.players = room.players.filter((p) => p.id !== player.id);
    const remainingHumans = room.players.filter((p) => !p.isBot);
    if (remainingHumans.length === 0) {
      clearTimers(room);
      rooms.delete(room.code);
      return;
    }
    if (player.isHost) {
      remainingHumans[0].isHost = true;
    }
    setEventBanner(room, `${player.name} đã rời phòng.`, 'neutral');
    broadcastRoom(room);
    return;
  }

  player.connected = false;
  player.socket = null;
  setEventBanner(room, `${player.name} tạm mất kết nối.`, 'neutral');
  broadcastRoom(room);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const summaries: RoomSummary[] = [];
    for (const room of rooms.values()) {
      if (room.isPrivate) continue;
      if (room.status !== 'LOBBY') continue;
      const hasConnectedHuman = room.players.some((p) => !p.isBot && p.connected);
      if (!hasConnectedHuman) continue;
      summaries.push({
        code: room.code,
        name: room.name,
        playerCount: room.players.length,
        maxPlayers: room.maxPlayers,
        status: room.status,
      });
    }
    res.json({ rooms: summaries.slice(0, 20) });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const heartbeatInterval = setInterval(() => {
    for (const client of wss.clients) {
      if ((client as WebSocket & { isAlive?: boolean }).isAlive === false) {
        client.terminate();
        continue;
      }
      (client as WebSocket & { isAlive?: boolean }).isAlive = false;
      client.ping();
    }

    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      const anyConnectedHuman = room.players.some((p) => !p.isBot && p.connected);
      if (!anyConnectedHuman && now - room.lastActivityAt > 30 * 1000) {
        clearTimers(room);
        rooms.delete(code);
      }
    }
  }, 25000);

  wss.on('close', () => clearInterval(heartbeatInterval));

  wss.on('connection', (ws: WebSocket) => {
    (ws as WebSocket & { isAlive?: boolean }).isAlive = true;
    ws.on('pong', () => {
      (ws as WebSocket & { isAlive?: boolean }).isAlive = true;
    });

    ws.on('message', (rawData) => {
      let msg: ClientMessage;
      try {
        const parsed = JSON.parse(rawData.toString());
        if (!parsed || typeof parsed !== 'object' || typeof parsed.type !== 'string') {
          sendSocket(ws, { type: 'error_notice', message: 'Gói tin không hợp lệ.' });
          return;
        }
        msg = parsed as ClientMessage;
      } catch {
        sendSocket(ws, { type: 'error_notice', message: 'Không thể đọc dữ liệu.' });
        return;
      }

      if (msg.type === 'create_room') {
        const prev = socketSession.get(ws);
        if (prev) {
          const oldRoom = rooms.get(prev.roomCode);
          const oldPlayer = oldRoom?.players.find((p) => p.id === prev.playerId);
          if (oldRoom && oldPlayer) removePlayerFromLobbyOrDisconnect(oldRoom, oldPlayer);
          socketSession.delete(ws);
        }

        const playerName = sanitizeText(msg.playerName, 'Người chơi 1', 22);
        const roomName = sanitizeText(msg.roomName, `Phòng của ${playerName}`, 32);
        const maxPlayers = Math.max(2, Math.min(5, Number(msg.maxPlayers) || 4));
        const isPrivate = Boolean(msg.isPrivate);
        const code = generateRoomCode();
        const playerId = uid('plr');
        const sessionToken = crypto.randomBytes(16).toString('hex');

        const host: ServerPlayer = {
          id: playerId,
          name: playerName,
          sessionToken,
          avatarIndex: crypto.randomInt(0, 6),
          hand: [],
          alive: true,
          connected: true,
          isBot: false,
          isHost: true,
          socket: ws,
        };

        const room: RoomState = {
          code,
          name: roomName,
          isPrivate,
          maxPlayers,
          status: 'LOBBY',
          players: [host],
          deck: [],
          discardPile: [],
          currentTurnIndex: 0,
          turnsRemaining: 1,
          pending: null,
          pendingTimer: null,
          botTimer: null,
          futurePeekByPlayer: {},
          lastEventBanner: null,
          logs: [],
          roundNumber: 1,
          roundVisitedIds: new Set(),
          winnerId: null,
          lastActivityAt: Date.now(),
        };

        rooms.set(code, room);
        socketSession.set(ws, { roomCode: code, playerId });
        addLog(room, `${playerName} đã tạo phòng ${code}.`, 'neutral', false);
        sendSocket(ws, { type: 'session_assigned', roomCode: code, playerId, sessionToken });
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'join_room' || msg.type === 'reconnect_room') {
        const code = sanitizeText(msg.roomCode, '', 8).toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendSocket(ws, { type: 'error_notice', message: `Không tìm thấy phòng ${code || ''}.` });
          return;
        }

        if (msg.sessionToken) {
          const existing = room.players.find(
            (p) => !p.isBot && p.sessionToken === msg.sessionToken
          );
          if (existing) {
            existing.socket = ws;
            existing.connected = true;
            socketSession.set(ws, { roomCode: code, playerId: existing.id });
            sendSocket(ws, {
              type: 'session_assigned',
              roomCode: code,
              playerId: existing.id,
              sessionToken: existing.sessionToken,
            });
            broadcastRoom(room);
            return;
          }
        }

        if (msg.type === 'reconnect_room') {
          sendSocket(ws, { type: 'room_closed', reason: 'Phiên chơi trước đã hết hạn.' });
          return;
        }

        if (room.status !== 'LOBBY') {
          sendSocket(ws, { type: 'error_notice', message: 'Phòng này đang trong ván đấu.' });
          return;
        }
        if (room.players.length >= room.maxPlayers) {
          sendSocket(ws, { type: 'error_notice', message: 'Phòng đã đủ người chơi.' });
          return;
        }

        const playerName = sanitizeText(msg.playerName, `Mèo Thủ ${room.players.length + 1}`, 22);
        const playerId = uid('plr');
        const sessionToken = crypto.randomBytes(16).toString('hex');
        const usedAvatars = new Set(room.players.map((p) => p.avatarIndex));
        let avatarIndex = 0;
        for (let i = 0; i < 6; i++) {
          if (!usedAvatars.has(i)) {
            avatarIndex = i;
            break;
          }
        }

        const joiner: ServerPlayer = {
          id: playerId,
          name: playerName,
          sessionToken,
          avatarIndex,
          hand: [],
          alive: true,
          connected: true,
          isBot: false,
          isHost: false,
          socket: ws,
        };

        room.players.push(joiner);
        socketSession.set(ws, { roomCode: code, playerId });
        addLog(room, `${playerName} đã tham gia phòng.`, 'neutral', false);
        sendSocket(ws, { type: 'session_assigned', roomCode: code, playerId, sessionToken });
        broadcastRoom(room);
        return;
      }

      const session = socketSession.get(ws);
      if (!session) {
        sendSocket(ws, { type: 'error_notice', message: 'Bạn chưa tham gia phòng nào.' });
        return;
      }
      const room = rooms.get(session.roomCode);
      if (!room) {
        sendSocket(ws, { type: 'room_closed', reason: 'Phòng đã đóng.' });
        return;
      }
      const player = room.players.find((p) => p.id === session.playerId);
      if (!player) {
        sendSocket(ws, { type: 'error_notice', message: 'Không tìm thấy thông tin người chơi.' });
        return;
      }

      switch (msg.type) {
        case 'leave_room': {
          socketSession.delete(ws);
          if (room.status === 'LOBBY') {
            removePlayerFromLobbyOrDisconnect(room, player);
            return;
          }

          player.alive = false;
          player.connected = false;
          player.socket = null;
          room.discardPile.push(...player.hand);
          player.hand = [];

          const remainingConnectedHumans = room.players.filter(
            (p) => !p.isBot && p.connected && p.id !== player.id
          );
          if (remainingConnectedHumans.length === 0) {
            clearTimers(room);
            rooms.delete(room.code);
            return;
          }

          if (player.isHost) {
            player.isHost = false;
            remainingConnectedHumans[0].isHost = true;
          }

          addLog(room, `${player.name} đã rời trận đấu.`, 'danger', true);
          if (!checkWinner(room)) {
            const current = room.players[room.currentTurnIndex];
            if (current && current.id === player.id) {
              advanceTurn(room, 1);
            }
            broadcastRoom(room);
          }
          return;
        }

        case 'close_room': {
          if (!player.isHost) {
            sendSocket(ws, { type: 'error_notice', message: 'Chỉ chủ phòng mới có thể hủy phòng.' });
            return;
          }
          clearTimers(room);
          for (const p of room.players) {
            if (!p.isBot && p.socket) {
              socketSession.delete(p.socket);
              if (p.id !== player.id) {
                sendSocket(p.socket, { type: 'room_closed', reason: 'Chủ phòng đã hủy phòng chơi.' });
              }
            }
          }
          rooms.delete(room.code);
          return;
        }

        case 'update_room_settings': {
          if (!player.isHost || room.status !== 'LOBBY') return;
          if (typeof msg.maxPlayers === 'number') {
            const nextMax = Math.max(2, Math.min(5, Math.floor(msg.maxPlayers)));
            if (nextMax >= room.players.length) room.maxPlayers = nextMax;
          }
          if (typeof msg.isPrivate === 'boolean') {
            room.isPrivate = msg.isPrivate;
          }
          broadcastRoom(room);
          return;
        }

        case 'add_bot': {
          if (!player.isHost || room.status !== 'LOBBY') return;
          if (room.players.length >= room.maxPlayers) {
            sendSocket(ws, { type: 'error_notice', message: 'Phòng đã đủ số lượng người chơi.' });
            return;
          }
          const botIdx = room.players.filter((p) => p.isBot).length;
          const botName = BOT_NAMES[botIdx % BOT_NAMES.length];
          room.players.push({
            id: uid('bot'),
            name: botName,
            sessionToken: '',
            avatarIndex: (room.players.length + 1) % 6,
            hand: [],
            alive: true,
            connected: true,
            isBot: true,
            isHost: false,
            socket: null,
          });
          addLog(room, `${botName} (Bot) đã vào bàn.`, 'neutral', false);
          broadcastRoom(room);
          return;
        }

        case 'remove_player': {
          if (!player.isHost || room.status !== 'LOBBY') return;
          if (msg.targetPlayerId === player.id) return;
          const target = room.players.find((p) => p.id === msg.targetPlayerId);
          if (!target) return;
          if (target.socket) {
            sendSocket(target.socket, { type: 'room_closed', reason: 'Chủ phòng đã mời bạn ra khỏi phòng.' });
            socketSession.delete(target.socket);
          }
          room.players = room.players.filter((p) => p.id !== msg.targetPlayerId);
          broadcastRoom(room);
          return;
        }

        case 'start_game': {
          if (!player.isHost || room.status !== 'LOBBY') return;
          if (room.players.length < 2) {
            sendSocket(ws, { type: 'error_notice', message: 'Cần ít nhất 2 người chơi để bắt đầu.' });
            return;
          }
          clearTimers(room);
          buildDeckAndDeal(room);
          broadcastRoom(room);
          scheduleBotIfNeeded(room);
          return;
        }

        case 'play_again': {
          if (!player.isHost || room.status !== 'GAME_OVER') return;
          clearTimers(room);
          buildDeckAndDeal(room);
          broadcastRoom(room);
          scheduleBotIfNeeded(room);
          return;
        }

        case 'play_cards': {
          const err = handlePlayCards(room, player, msg.cardIds, msg.targetPlayerId);
          if (err) sendSocket(ws, { type: 'error_notice', message: err });
          return;
        }

        case 'draw_card': {
          handleDrawCard(room, player);
          return;
        }

        case 'play_nope': {
          const err = handlePlayNope(room, player, msg.cardId);
          if (err) sendSocket(ws, { type: 'error_notice', message: err });
          return;
        }

        case 'pass_reaction': {
          const reaction = room.pending;
          if (!reaction || reaction.kind !== 'reaction_window') return;
          if (!player.alive) return;
          if (!reaction.passedPlayerIds.includes(player.id)) {
            reaction.passedPlayerIds.push(player.id);
          }
          const aliveHumans = room.players.filter(
            (p) => p.alive && !p.isBot && p.id !== reaction.actorId
          );
          const allHumansPassed = aliveHumans.every((p) =>
            reaction.passedPlayerIds.includes(p.id)
          );
          if (allHumansPassed && reaction.nopeCount === 0) {
            resolveReactionWindow(room);
          } else {
            broadcastRoom(room);
          }
          return;
        }

        case 'defuse_insert': {
          completeDefuseInsert(room, player.id, msg.index);
          return;
        }

        case 'favor_select': {
          const pendingFavor = room.pending;
          if (!pendingFavor || pendingFavor.kind !== 'favor_give') return;
          if (pendingFavor.targetId !== player.id) return;
          const idx = player.hand.findIndex((c) => c.id === msg.cardId);
          if (idx === -1) return;
          const actor = room.players.find((p) => p.id === pendingFavor.actorId);
          if (room.pendingTimer) {
            clearTimeout(room.pendingTimer);
            room.pendingTimer = null;
          }
          const [given] = player.hand.splice(idx, 1);
          room.pending = null;
          if (actor && actor.alive) {
            actor.hand.push(given);
            addLog(room, `${actor.name} dùng Xin Xỏ lấy 1 lá từ ${player.name}.`, 'action', true);
          }
          broadcastRoom(room);
          scheduleBotIfNeeded(room);
          return;
        }

        case 'three_pair_demand': {
          const err = handleThreePairDemand(room, player, msg.cardType);
          if (err) sendSocket(ws, { type: 'error_notice', message: err });
          return;
        }

        case 'five_combo_take': {
          const err = handleFiveComboTake(room, player, msg.cardId);
          if (err) sendSocket(ws, { type: 'error_notice', message: err });
          return;
        }

        case 'dismiss_future': {
          delete room.futurePeekByPlayer[player.id];
          broadcastRoom(room);
          return;
        }
      }
    });

    ws.on('close', () => {
      const session = socketSession.get(ws);
      if (!session) return;
      socketSession.delete(ws);
      const room = rooms.get(session.roomCode);
      if (!room) return;
      const player = room.players.find((p) => p.id === session.playerId);
      if (!player) return;
      if (player.socket === ws) {
        removePlayerFromLobbyOrDisconnect(room, player);
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Meo No server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
