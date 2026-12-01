import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  History,
  LogOut,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TABLE_BACKDROP_URL } from '../lib/cardArtwork.ts';
import { soundEngine } from '../lib/sound.ts';
import { CARD_CATALOG, type Card, type CardType, type ClientGameState } from '../shared/types.ts';
import { AvatarCat } from './AvatarCat.tsx';
import { CardBack, CardVisual } from './CardVisual.tsx';
import { CatLogo } from './CatLogo.tsx';

interface GameTableProps {
  state: ClientGameState;
  muted: boolean;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onPlayCards: (cardIds: string[], targetPlayerId?: string) => void;
  onDrawCard: () => void;
  onPlayNope: (cardId: string) => void;
  onPassReaction: () => void;
  onDefuseInsert: (index: number) => void;
  onFavorSelect: (cardId: string) => void;
  onThreePairDemand: (cardType: CardType) => void;
  onFiveComboTake: (cardId: string) => void;
  onDismissFuture: () => void;
  onPlayAgain: () => void;
  onLeaveRoom: () => void;
  onCloseRoom: () => void;
}

const DEMANDABLE_TYPES: CardType[] = [
  'defuse',
  'nope',
  'attack',
  'skip',
  'favor',
  'shuffle',
  'see_the_future',
  'cat_taco',
  'cat_melon',
  'cat_potato',
  'cat_rainbow',
  'cat_beard',
];

export const GameTable: React.FC<GameTableProps> = ({
  state,
  muted,
  onToggleMute,
  onOpenRules,
  onPlayCards,
  onDrawCard,
  onPlayNope,
  onPassReaction,
  onDefuseInsert,
  onFavorSelect,
  onThreePairDemand,
  onFiveComboTake,
  onDismissFuture,
  onPlayAgain,
  onLeaveRoom,
  onCloseRoom,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectedType, setInspectedType] = useState<CardType | null>(null);
  const [targetId, setTargetId] = useState<string>('');
  const [showLogs, setShowLogs] = useState(false);
  const [boomShake, setBoomShake] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const serverOffsetRef = useRef(0);
  const prevTurnRef = useRef<string | null>(null);
  const prevBannerIdRef = useRef<string | null>(null);
  const prevStatusRef = useRef(state.status);
  const prevAliveCountRef = useRef(state.players.filter((p) => p.alive).length);

  useEffect(() => {
    serverOffsetRef.current = state.serverNow - Date.now();
  }, [state.serverNow]);

  useEffect(() => {
    if (!state.pendingAction) return;
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 80);
    return () => clearInterval(interval);
  }, [state.pendingAction]);

  useEffect(() => {
    const handSet = new Set(state.myHand.map((c) => c.id));
    setSelectedIds((prev) => prev.filter((id) => handSet.has(id)));
  }, [state.myHand]);

  useEffect(() => {
    if (state.currentTurnPlayerId === state.myPlayerId && prevTurnRef.current !== state.myPlayerId) {
      soundEngine.playTurnDing();
    }
    prevTurnRef.current = state.currentTurnPlayerId;

    const aliveCount = state.players.filter((p) => p.alive).length;
    if (aliveCount < prevAliveCountRef.current) {
      soundEngine.playExplosion();
      setBoomShake(true);
      const t = setTimeout(() => setBoomShake(false), 450);
      prevAliveCountRef.current = aliveCount;
      return () => clearTimeout(t);
    }
    prevAliveCountRef.current = aliveCount;

    if (state.status === 'GAME_OVER' && prevStatusRef.current !== 'GAME_OVER') {
      soundEngine.playVictory();
    }
    prevStatusRef.current = state.status;
  }, [state.currentTurnPlayerId, state.myPlayerId, state.players, state.status]);

  useEffect(() => {
    if (state.lastEventBanner && state.lastEventBanner.id !== prevBannerIdRef.current) {
      prevBannerIdRef.current = state.lastEventBanner.id;
      if (state.lastEventBanner.tone === 'nope') {
        soundEngine.playNopeAlert();
      } else if (state.lastEventBanner.tone === 'success') {
        soundEngine.playDefuseChime();
      } else if (state.lastEventBanner.tone === 'action') {
        soundEngine.playCardSnap();
      }
    }
  }, [state.lastEventBanner]);

  const me = state.players.find((p) => p.id === state.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const myIndex = state.players.findIndex((p) => p.id === state.myPlayerId);
  const opponents = useMemo(() => {
    if (myIndex === -1) return state.players;
    const ordered = [];
    for (let i = 1; i < state.players.length; i++) {
      ordered.push(state.players[(myIndex + i) % state.players.length]);
    }
    return ordered;
  }, [state.players, myIndex]);

  const aliveOpponentsWithCards = opponents.filter((p) => p.alive && p.cardCount > 0);
  const isMyTurn =
    state.status === 'PLAYING' &&
    state.currentTurnPlayerId === state.myPlayerId &&
    Boolean(me?.alive) &&
    state.pendingAction === null;

  const selectedCards = useMemo(() => {
    const map = new Map(state.myHand.map((c) => [c.id, c]));
    return selectedIds.map((id) => map.get(id)).filter((c): c is Card => Boolean(c));
  }, [state.myHand, selectedIds]);

  const selectionEvaluation = useMemo(() => {
    if (selectedCards.length === 0) {
      return { valid: false, needsTarget: false, label: 'Chọn lá bài trên tay hoặc rút bài để kết thúc lượt' };
    }
    if (selectedCards.length === 1) {
      const c = selectedCards[0];
      const meta = CARD_CATALOG[c.type];
      if (c.type === 'defuse' || c.type === 'nope' || c.type === 'exploding_kitten' || meta.isCatCard) {
        return {
          valid: false,
          needsTarget: false,
          label:
            c.type === 'nope'
              ? 'Chặn Đứng chỉ dùng khi có người vừa đánh bài'
              : c.type === 'defuse'
              ? 'Gỡ Bom tự kích hoạt khi bạn rút trúng Mèo Nổ'
              : `${meta.name} cần ghép 2 hoặc 3 lá giống nhau`,
        };
      }
      return {
        valid: true,
        needsTarget: c.type === 'favor',
        label: `Đánh ${meta.name}`,
      };
    }
    if (selectedCards.length === 2) {
      const same = selectedCards[0].type === selectedCards[1].type;
      return {
        valid: same,
        needsTarget: same,
        label: same ? `Đánh bộ đôi ${CARD_CATALOG[selectedCards[0].type].name}` : 'Bộ đôi phải gồm 2 lá giống nhau',
      };
    }
    if (selectedCards.length === 3) {
      const same = selectedCards.every((c) => c.type === selectedCards[0].type);
      return {
        valid: same,
        needsTarget: same,
        label: same ? `Đánh bộ ba ${CARD_CATALOG[selectedCards[0].type].name}` : 'Bộ ba phải gồm 3 lá giống nhau',
      };
    }
    if (selectedCards.length === 5) {
      const distinct = new Set(selectedCards.map((c) => c.type)).size === 5;
      return {
        valid: distinct,
        needsTarget: false,
        label: distinct ? 'Đánh bộ 5 lá khác loại (Nhặt bài bỏ)' : 'Bộ 5 lá phải khác loại hoàn toàn',
      };
    }
    return {
      valid: false,
      needsTarget: false,
      label: 'Chỉ hỗ trợ đánh 1 lá, bộ 2 giống nhau, bộ 3 giống nhau hoặc bộ 5 khác loại',
    };
  }, [selectedCards]);

  useEffect(() => {
    if (selectionEvaluation.needsTarget) {
      if (!aliveOpponentsWithCards.some((o) => o.id === targetId)) {
        setTargetId(aliveOpponentsWithCards[0]?.id ?? '');
      }
    }
  }, [selectionEvaluation.needsTarget, aliveOpponentsWithCards, targetId]);

  const toggleCard = (id: string, type: CardType) => {
    setInspectedType(type);
    if (!isMyTurn) return;
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  const handleConfirmPlay = () => {
    if (!isMyTurn || !selectionEvaluation.valid) return;
    if (selectionEvaluation.needsTarget && !targetId) return;
    soundEngine.playCardSnap();
    onPlayCards(selectedIds, selectionEvaluation.needsTarget ? targetId : undefined);
    setSelectedIds([]);
  };

  const handleDrawClick = () => {
    if (!isMyTurn) return;
    soundEngine.playDrawFlip();
    setSelectedIds([]);
    onDrawCard();
  };

  const pending = state.pendingAction;
  const reaction = pending?.kind === 'reaction_window' ? pending : null;
  const myNopeCard = state.myHand.find((c) => c.type === 'nope');
  const iPassedReaction = Boolean(
    reaction && reaction.passedPlayerIds.includes(state.myPlayerId)
  );
  const canINope = Boolean(
    reaction &&
      me?.alive &&
      myNopeCard &&
      (reaction.nopeCount > 0 || reaction.actorId !== state.myPlayerId)
  );

  const estServerNow = nowMs + serverOffsetRef.current;
  const pendingRemainingMs = pending ? Math.max(0, pending.expiresAt - estServerNow) : 0;
  const pendingTotalMs = pending?.kind === 'reaction_window' ? (pending.nopeCount > 0 ? 3200 : 3800) : 16000;
  const pendingPct = Math.max(0, Math.min(100, (pendingRemainingMs / pendingTotalMs) * 100));

  const lastDiscard = state.discardPile.length > 0 ? state.discardPile[state.discardPile.length - 1] : null;
  const currentTurnPlayer = state.players.find((p) => p.id === state.currentTurnPlayerId);
  const explosionChancePct =
    state.deckCount > 0
      ? Math.round((state.explodingKittensRemaining / state.deckCount) * 100)
      : 0;
  const winner = state.players.find((p) => p.id === state.winnerId);

  const activeInspectMeta = inspectedType ? CARD_CATALOG[inspectedType] : null;

  return (
    <div
      className={`relative h-screen w-full overflow-hidden flex flex-col justify-between bg-[#081C16] ${
        boomShake ? 'animate-boom-shake' : ''
      }`}
    >
      {/* Felt Table Backdrop */}
      <img
        src={TABLE_BACKDROP_URL}
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 w-full h-full object-cover opacity-35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,rgba(14,58,42,0.45)_0%,rgba(5,16,12,0.92)_88%)]"
      />

      {/* TOP PERIMETER: Room controls + Opponents */}
      <header className="relative z-20 px-4 sm:px-6 pt-3 pb-2 flex items-start justify-between gap-4">
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <CatLogo size={38} />
          <div className="flex flex-col text-xs text-emerald-200/80">
            <span className="font-bold text-sm text-[#FFFDF7] font-[family-name:var(--font-display)]">
              {state.roomName}
            </span>
            <span className="font-mono tabular-nums">Mã: {state.roomCode}</span>
          </div>
        </div>

        {/* Opponents Row */}
        <div className="flex-1 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
          {opponents.map((opp) => {
            const isTurn = state.currentTurnPlayerId === opp.id && state.status === 'PLAYING';
            const isTargeted = selectionEvaluation.needsTarget && targetId === opp.id;
            const selectableTarget =
              isMyTurn && selectionEvaluation.needsTarget && opp.alive && opp.cardCount > 0;

            return (
              <button
                key={opp.id}
                type="button"
                disabled={!selectableTarget}
                onClick={() => {
                  if (selectableTarget) setTargetId(opp.id);
                }}
                className={`flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border transition-transform duration-150 text-left ${
                  !opp.alive
                    ? 'bg-[#071611]/60 border-rose-900/50 opacity-60'
                    : isTargeted
                    ? 'bg-amber-950/85 border-amber-400 ring-2 ring-amber-400/50 scale-[1.03]'
                    : isTurn
                    ? 'bg-[#123529]/95 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.25)]'
                    : 'bg-[#0C241C]/90 border-emerald-700/60'
                } ${selectableTarget ? 'cursor-pointer hover:-translate-y-0.5' : 'cursor-default'}`}
              >
                <AvatarCat index={opp.avatarIndex} alive={opp.alive} size={38} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#FFFDF7] max-w-[125px] truncate">
                    <span className="truncate">{opp.name}</span>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-emerald-200/80">
                    {!opp.alive ? (
                      <span className="text-rose-300 font-semibold">Đã nổ</span>
                    ) : (
                      <>
                        <span>{opp.cardCount} lá</span>
                        {isTurn && (
                          <span className="text-amber-300 font-semibold">
                            {' '}
                            · Đang lượt{state.turnsRemaining > 1 ? ` (x${state.turnsRemaining})` : ''}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Utility Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowLogs((v) => !v)}
            className="p-2 rounded-xl bg-[#0C241C]/90 border border-emerald-700/60 text-emerald-100 hover:bg-emerald-900 transition-colors cursor-pointer"
            title="Nhật ký ván đấu"
            aria-label="Mở nhật ký ván đấu"
          >
            <History className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            className="p-2 rounded-xl bg-[#0C241C]/90 border border-emerald-700/60 text-emerald-100 hover:bg-emerald-900 transition-colors cursor-pointer"
            title="Luật chơi"
            aria-label="Xem luật chơi"
          >
            <BookOpen className="w-4 h-4 text-amber-300" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-xl bg-[#0C241C]/90 border border-emerald-700/60 text-emerald-100 hover:bg-emerald-900 transition-colors cursor-pointer"
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          {isHost && (
            <button
              type="button"
              onClick={onCloseRoom}
              className="p-2 rounded-xl bg-rose-950/90 border border-rose-500/50 text-rose-200 hover:bg-rose-900 transition-colors cursor-pointer"
              title="Hủy phòng"
              aria-label="Hủy phòng"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onLeaveRoom}
            className="p-2 rounded-xl bg-[#0C241C]/90 border border-emerald-700/60 text-rose-200 hover:bg-rose-950/80 transition-colors cursor-pointer"
            title="Rời bàn"
            aria-label="Rời bàn"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* CENTER PLAYFIELD (>85% Open Table) */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 gap-3.5 min-h-0">
        {/* Compact Event / Turn Status Line */}
        <div className="text-center max-w-xl px-4">
          {state.lastEventBanner ? (
            <p
              className={`text-sm font-semibold ${
                state.lastEventBanner.tone === 'danger'
                  ? 'text-rose-300'
                  : state.lastEventBanner.tone === 'nope'
                  ? 'text-rose-300'
                  : state.lastEventBanner.tone === 'success'
                  ? 'text-emerald-300'
                  : 'text-amber-200'
              }`}
            >
              {state.lastEventBanner.text}
            </p>
          ) : (
            <p className="text-sm text-emerald-100/80">
              {currentTurnPlayer
                ? `Lượt của ${currentTurnPlayer.name}`
                : 'Đang chuẩn bị bàn chơi...'}
            </p>
          )}
        </div>

        {/* Draw Pile & Discard Pile */}
        <div className="flex items-center justify-center gap-8 sm:gap-14">
          {/* Draw Deck */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              {state.deckCount > 2 && (
                <div className="pointer-events-none absolute -top-1.5 -left-1.5 w-32 sm:w-36 h-48 sm:h-52 rounded-2xl bg-[#6B102B] border border-rose-950 opacity-85" />
              )}
              <CardBack
                size="md"
                active={isMyTurn}
                onClick={handleDrawClick}
                label={isMyTurn ? 'NHẤP RÚT BÀI' : 'XẤP BÀI RÚT'}
              />
            </div>
            <div className="text-center text-xs font-mono tabular-nums text-emerald-100/85">
              <span>Còn {state.deckCount} lá</span>
              <span aria-hidden="true"> · </span>
              <span className={explosionChancePct >= 30 ? 'text-rose-300 font-bold' : 'text-amber-300'}>
                {state.explodingKittensRemaining} Mèo Nổ ({explosionChancePct}%)
              </span>
            </div>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-2">
            {lastDiscard ? (
              <div key={lastDiscard.id} className="animate-card-enter">
                <CardVisual type={lastDiscard.type} size="md" />
              </div>
            ) : (
              <div className="w-32 sm:w-36 h-48 sm:h-52 rounded-2xl border-2 border-dashed border-emerald-700/55 bg-[#071611]/45 flex items-center justify-center text-xs text-emerald-200/50 text-center px-3">
                Chồng bài bỏ trống
              </div>
            )}
            <div className="text-xs font-mono tabular-nums text-emerald-200/70">
              Bài đã đánh: {state.discardPile.length}
            </div>
          </div>
        </div>

        {/* Reaction Window Bar (Nope!) */}
        {reaction && (
          <div className="w-full max-w-lg rounded-2xl bg-[#1A1014]/95 border border-rose-400/65 px-5 py-3.5 shadow-2xl space-y-2.5 animate-card-enter">
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs sm:text-sm font-semibold text-rose-100">
                {reaction.nopeCount % 2 === 1 ? (
                  <span>
                    <strong className="text-rose-300">{reaction.lastNoperName}</strong> đang CHẶN{' '}
                    {reaction.actionLabel}!
                  </span>
                ) : reaction.nopeCount > 0 ? (
                  <span>
                    <strong className="text-amber-300">{reaction.lastNoperName}</strong> lật kèo!{' '}
                    {reaction.actionLabel} có hiệu lực lại!
                  </span>
                ) : (
                  <span>
                    <strong>{reaction.actorName}</strong> vừa đánh{' '}
                    <strong className="text-amber-300">{reaction.actionLabel}</strong>
                    {reaction.targetName ? ` → ${reaction.targetName}` : ''}
                  </span>
                )}
              </div>
              <span className="text-xs font-mono tabular-nums text-rose-200 shrink-0">
                {(pendingRemainingMs / 1000).toFixed(1)}s
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-rose-950 overflow-hidden">
              <div
                className="h-full bg-rose-400 transition-[width] duration-75"
                style={{ width: `${pendingPct}%` }}
              />
            </div>

            {canINope && myNopeCard && (
              <div className="flex items-center justify-end gap-2 pt-1">
                {!iPassedReaction && reaction.nopeCount === 0 && (
                  <button
                    type="button"
                    onClick={onPassReaction}
                    className="px-3.5 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-medium text-stone-200 transition-colors cursor-pointer"
                  >
                    Cho qua
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onPlayNope(myNopeCard.id)}
                  className="px-4 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-xs font-bold text-white shadow cursor-pointer"
                >
                  CHẶN ĐỨNG! (Nope)
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* BOTTOM PERIMETER: Player Action Bar + Hand */}
      <section className="relative z-20 px-4 sm:px-6 pb-3 pt-2 bg-gradient-to-t from-[#05120D] via-[#05120D]/90 to-transparent">
        {/* Status & Controls Strip */}
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-3 mb-1.5">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarCat index={me?.avatarIndex ?? 0} alive={me?.alive ?? true} size={38} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <span className="truncate">{me?.name ?? 'Bạn'}</span>
                {!me?.alive ? (
                  <span className="text-xs font-semibold text-rose-400">· Đã bị loại</span>
                ) : isMyTurn ? (
                  <span className="text-xs font-semibold text-amber-300">
                    · Lượt của bạn{state.turnsRemaining > 1 ? ` (còn ${state.turnsRemaining} lượt)` : ''}
                  </span>
                ) : (
                  <span className="text-xs font-normal text-emerald-200/70">· Đang chờ lượt</span>
                )}
              </div>
              <div className="text-xs text-emerald-100/80 truncate">
                {activeInspectMeta && selectedIds.length === 0
                  ? `${activeInspectMeta.name}: ${activeInspectMeta.shortDesc}`
                  : selectionEvaluation.label}
              </div>
            </div>
          </div>

          {/* Target Picker + Action CTAs */}
          <div className="flex flex-wrap items-center gap-2">
            {isMyTurn && selectionEvaluation.needsTarget && aliveOpponentsWithCards.length > 0 && (
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                aria-label="Chọn đối thủ mục tiêu"
                className="rounded-2xl bg-[#0C241C] border border-amber-400/70 px-3 py-2 text-xs font-semibold text-amber-200 focus:outline-none"
              >
                {aliveOpponentsWithCards.map((o) => (
                  <option key={o.id} value={o.id}>
                    Mục tiêu: {o.name} ({o.cardCount} lá)
                  </option>
                ))}
              </select>
            )}

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-3.5 py-2 rounded-2xl bg-emerald-950/90 border border-emerald-700/60 text-xs font-medium text-emerald-200 hover:text-white cursor-pointer whitespace-nowrap"
              >
                Bỏ chọn
              </button>
            )}

            {isMyTurn && selectionEvaluation.valid && (
              <button
                type="button"
                onClick={handleConfirmPlay}
                disabled={selectionEvaluation.needsTarget && !targetId}
                className="px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-[#1C1917] text-xs sm:text-sm font-extrabold shadow-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Đánh bài ({selectedIds.length})
              </button>
            )}

            {isMyTurn && (
              <button
                type="button"
                onClick={handleDrawClick}
                className="px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Rút bài ({state.turnsRemaining})
              </button>
            )}
          </div>
        </div>

        {/* Player Hand */}
        <div className="mx-auto max-w-6xl overflow-x-auto pb-1 pt-4">
          <div className="flex items-end justify-start sm:justify-center gap-2 sm:gap-2.5 min-w-max px-2">
            {state.myHand.map((card) => {
              const isSelected = selectedIds.includes(card.id);
              const meta = CARD_CATALOG[card.type];
              const isStandAlonePlayable =
                isMyTurn &&
                card.type !== 'defuse' &&
                card.type !== 'nope' &&
                card.type !== 'exploding_kitten' &&
                !meta.isCatCard;

              return (
                <CardVisual
                  key={card.id}
                  type={card.type}
                  size="sm"
                  selected={isSelected}
                  highlight={isStandAlonePlayable && selectedIds.length === 0}
                  disabled={!isMyTurn && !isSelected}
                  onMouseEnter={() => setInspectedType(card.type)}
                  onClick={() => toggleCard(card.id, card.type)}
                />
              );
            })}
            {state.myHand.length === 0 && (
              <div className="py-8 text-xs text-emerald-200/55">Bạn không còn lá bài nào trên tay.</div>
            )}
          </div>
        </div>
      </section>

      {/* COLLAPSIBLE ACTION LOG DRAWER */}
      {showLogs && (
        <aside className="fixed top-16 right-4 z-40 w-80 max-h-96 rounded-2xl bg-[#0B2019]/95 border border-emerald-700/60 shadow-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-emerald-800/70">
            <span className="text-sm font-bold text-white">Nhật ký ván đấu</span>
            <button
              type="button"
              onClick={() => setShowLogs(false)}
              className="p-1 rounded text-emerald-200 hover:text-white cursor-pointer"
              aria-label="Đóng nhật ký"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-3 space-y-2 overflow-y-auto text-xs">
            {state.logs.map((entry) => (
              <div
                key={entry.id}
                className={`leading-snug ${
                  entry.tone === 'danger'
                    ? 'text-rose-300'
                    : entry.tone === 'nope'
                    ? 'text-rose-300'
                    : entry.tone === 'success'
                    ? 'text-emerald-300'
                    : 'text-emerald-100/80'
                }`}
              >
                {entry.text}
              </div>
            ))}
          </div>
        </aside>
      )}

      {/* MODAL: SEE THE FUTURE */}
      {state.futurePeekCards && state.futurePeekCards.length > 0 && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#0D251D] border border-teal-400/60 p-6 shadow-2xl text-center space-y-4">
            <div className="flex items-center justify-center gap-2 text-teal-300 font-bold text-lg">
              <Sparkles className="w-5 h-5" />
              <span>Tiên Tri — 3 lá trên cùng xấp bài</span>
            </div>
            <p className="text-xs text-emerald-100/80">
              Thứ tự từ trái sang phải là thứ tự rút bài tiếp theo.
            </p>
            <div className="flex items-center justify-center gap-3 sm:gap-4 pt-1">
              {state.futurePeekCards.map((c, idx) => (
                <div key={c.id} className="flex flex-col items-center gap-1.5">
                  <span className="text-xs font-mono font-bold text-amber-300">
                    {idx === 0 ? 'Tiếp theo (#1)' : `#${idx + 1}`}
                  </span>
                  <CardVisual type={c.type} size="sm" />
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={onDismissFuture}
              className="mt-2 px-6 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-500 text-sm font-bold text-white cursor-pointer"
            >
              Đã ghi nhớ
            </button>
          </div>
        </div>
      )}

      {/* MODAL: DEFUSE PLACEMENT */}
      {pending?.kind === 'defuse_placement' && pending.playerId === state.myPlayerId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#0D251D] border border-emerald-400/70 p-6 shadow-2xl space-y-4 text-center">
            <div className="flex items-center justify-center gap-2 text-emerald-300 font-bold text-lg">
              <ShieldAlert className="w-5 h-5" />
              <span>Gỡ Bom thành công!</span>
            </div>
            <p className="text-sm text-emerald-100/90">
              Hãy bí mật giấu lại lá <strong>Mèo Nổ</strong> vào xấp bài rút ({pending.deckSize} lá).{' '}
              <span className="font-mono tabular-nums text-amber-300">
                ({(pendingRemainingMs / 1000).toFixed(0)}s)
              </span>
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {[
                { label: 'Trên cùng (#1)', idx: 0 },
                { label: 'Vị trí thứ 2', idx: Math.min(1, pending.deckSize) },
                { label: 'Vị trí thứ 3', idx: Math.min(2, pending.deckSize) },
                { label: 'Chính giữa xấp', idx: Math.floor(pending.deckSize / 2) },
                { label: 'Đáy xấp bài', idx: pending.deckSize },
                { label: 'Ngẫu nhiên bí mật', idx: Math.floor(Math.random() * (pending.deckSize + 1)) },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    soundEngine.playDefuseChime();
                    onDefuseInsert(opt.idx);
                  }}
                  className="px-3.5 py-2.5 rounded-2xl bg-[#071611] hover:bg-emerald-800 border border-emerald-700/70 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: FAVOR GIVE */}
      {pending?.kind === 'favor_give' && pending.targetId === state.myPlayerId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-[#0D251D] border border-violet-400/60 p-6 shadow-2xl space-y-4 text-center">
            <h3 className="text-lg font-bold text-violet-200">
              {pending.actorName} dùng Xin Xỏ nhắm vào bạn!
            </h3>
            <p className="text-sm text-emerald-100/85">
              Chọn 1 lá bài trên tay để đưa cho họ.{' '}
              <span className="font-mono tabular-nums text-amber-300">
                ({(pendingRemainingMs / 1000).toFixed(0)}s)
              </span>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 max-h-72 overflow-y-auto py-2">
              {state.myHand.map((c) => (
                <CardVisual
                  key={c.id}
                  type={c.type}
                  size="sm"
                  onClick={() => onFavorSelect(c.id)}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: THREE OF A KIND DEMAND */}
      {pending?.kind === 'three_pair_pick' && pending.actorId === state.myPlayerId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#0D251D] border border-amber-400/60 p-6 shadow-2xl space-y-4 text-center">
            <h3 className="text-lg font-bold text-amber-300">
              Bộ ba! Chọn tên lá bài muốn lấy từ {pending.targetName}
            </h3>
            <p className="text-xs text-emerald-100/80 font-mono tabular-nums">
              Thời gian còn lại: {(pendingRemainingMs / 1000).toFixed(0)}s
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMANDABLE_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onThreePairDemand(t)}
                  className="px-3 py-2.5 rounded-2xl bg-[#071611] hover:bg-amber-400 hover:text-[#1C1917] border border-emerald-700/70 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  {CARD_CATALOG[t].name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: FIVE DIFFERENT CARDS PICK */}
      {pending?.kind === 'five_combo_pick' && pending.actorId === state.myPlayerId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-[#0D251D] border border-amber-400/60 p-6 shadow-2xl space-y-4 text-center">
            <h3 className="text-lg font-bold text-amber-300">
              Bộ 5 lá khác loại! Chọn 1 lá từ chồng bài bỏ
            </h3>
            <p className="text-xs text-emerald-100/80 font-mono tabular-nums">
              Thời gian còn lại: {(pendingRemainingMs / 1000).toFixed(0)}s
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 max-h-72 overflow-y-auto py-2">
              {pending.availableCards.map((c) => (
                <CardVisual
                  key={c.id}
                  type={c.type}
                  size="sm"
                  onClick={() => onFiveComboTake(c.id)}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: GAME OVER */}
      {state.status === 'GAME_OVER' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#0D251D] border border-amber-400/70 p-7 shadow-2xl text-center space-y-5 animate-card-enter">
            <div className="flex justify-center">
              <CatLogo size={76} />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-[#FFFDF7] font-[family-name:var(--font-display)]">
                {winner?.id === state.myPlayerId
                  ? 'Bạn đã chiến thắng!'
                  : `${winner?.name ?? 'Người chơi'} chiến thắng!`}
              </h2>
              <p className="mt-1.5 text-sm text-emerald-100/80">
                Sống sót cuối cùng sau {state.discardPile.length} lá bài đã đánh.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              {isHost ? (
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#1C1917] font-extrabold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Chơi ván mới</span>
                </button>
              ) : (
                <div className="flex-1 py-3 px-4 rounded-2xl bg-[#071611] border border-emerald-800 text-xs text-emerald-200/80">
                  Chờ chủ phòng bắt đầu ván mới...
                </div>
              )}
              {isHost && (
                <button
                  type="button"
                  onClick={onCloseRoom}
                  className="px-4 py-3 rounded-2xl bg-rose-900/90 hover:bg-rose-800 text-sm font-semibold text-rose-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Hủy phòng
                </button>
              )}
              <button
                type="button"
                onClick={onLeaveRoom}
                className="px-4 py-3 rounded-2xl bg-emerald-900 hover:bg-emerald-800 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Về sảnh
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
