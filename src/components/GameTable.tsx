import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  History,
  LogOut,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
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
  const [hoveredType, setHoveredType] = useState<CardType | null>(null);
  const [targetId, setTargetId] = useState<string>('');
  const [showLogs, setShowLogs] = useState(false);
  const [selectedRoundFilter, setSelectedRoundFilter] = useState<number | 'all'>('all');
  const [roundSortDesc, setRoundSortDesc] = useState(true);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [boomShake, setBoomShake] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [handScrollState, setHandScrollState] = useState({
    canLeft: false,
    canRight: false,
    overflowing: false,
  });

  const handScrollRef = useRef<HTMLDivElement | null>(null);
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

  const updateHandScrollState = () => {
    const el = handScrollRef.current;
    if (!el) return;
    const overflowing = el.scrollWidth > el.clientWidth + 4;
    const canLeft = el.scrollLeft > 4;
    const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setHandScrollState((prev) =>
      prev.overflowing === overflowing && prev.canLeft === canLeft && prev.canRight === canRight
        ? prev
        : { overflowing, canLeft, canRight }
    );
  };

  useEffect(() => {
    const el = handScrollRef.current;
    if (!el) return;

    updateHandScrollState();

    const handleWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 4) return;
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (delta !== 0) {
        e.preventDefault();
        el.scrollLeft += delta;
        updateHandScrollState();
      }
    };

    const handleScroll = () => updateHandScrollState();
    const handleResize = () => updateHandScrollState();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateHandScrollState())
        : null;
    resizeObserver?.observe(el);

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    return () => {
      resizeObserver?.disconnect();
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => updateHandScrollState());
    return () => cancelAnimationFrame(raf);
  }, [state.myHand.length]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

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
      return { valid: false, needsTarget: false, label: 'Rê chuột vào lá bài để xem tên & công dụng' };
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

  const toggleCard = (id: string) => {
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
  const hasOtherAliveHuman = state.players.some(
    (p) => p.alive && !p.isBot && p.id !== (reaction?.actorId ?? '')
  );
  const pendingTotalMs =
    pending?.kind === 'reaction_window'
      ? pending.nopeCount > 0
        ? 5500
        : hasOtherAliveHuman
        ? 6500
        : 2000
      : 16000;
  const pendingPct = Math.max(0, Math.min(100, (pendingRemainingMs / pendingTotalMs) * 100));

  const lastDiscard = state.discardPile.length > 0 ? state.discardPile[state.discardPile.length - 1] : null;
  const currentTurnPlayer = state.players.find((p) => p.id === state.currentTurnPlayerId);
  const explosionChancePct =
    state.deckCount > 0
      ? Math.round((state.explodingKittensRemaining / state.deckCount) * 100)
      : 0;
  const winner = state.players.find((p) => p.id === state.winnerId);

  const hoverMeta = hoveredType ? CARD_CATALOG[hoveredType] : null;
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const groupedRounds = useMemo(() => {
    const byRound = new Map<number, typeof state.logs>();
    for (const entry of state.logs) {
      const roundNum = typeof entry.round === 'number' && entry.round > 0 ? entry.round : 1;
      const bucket = byRound.get(roundNum);
      if (bucket) {
        bucket.push(entry);
      } else {
        byRound.set(roundNum, [entry]);
      }
    }

    const rounds = Array.from(byRound.entries()).map(([round, entries]) => ({
      round,
      // state.logs arrives newest-first; reverse each round so events read step 1 -> N
      entries: [...entries].reverse(),
    }));

    rounds.sort((a, b) => (roundSortDesc ? b.round - a.round : a.round - b.round));
    return rounds;
  }, [state.logs, roundSortDesc]);

  const availableRoundNumbers = useMemo(
    () => [...groupedRounds].map((r) => r.round).sort((a, b) => a - b),
    [groupedRounds]
  );

  const visibleRounds = useMemo(() => {
    if (selectedRoundFilter === 'all') return groupedRounds;
    return groupedRounds.filter((r) => r.round === selectedRoundFilter);
  }, [groupedRounds, selectedRoundFilter]);

  useEffect(() => {
    if (selectedRoundFilter !== 'all' && !availableRoundNumbers.includes(selectedRoundFilter)) {
      setSelectedRoundFilter('all');
    }
  }, [availableRoundNumbers, selectedRoundFilter]);

  const stopSpeech = () => {
    if (speechSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancellation errors
      }
    }
    setSpeakingKey(null);
  };

  const toggleSpeakText = (key: string, text: string) => {
    if (!speechSupported) return;
    if (speakingKey === key) {
      stopSpeech();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'vi-VN';
      utterance.rate = 1.05;
      utterance.onend = () => setSpeakingKey((curr) => (curr === key ? null : curr));
      utterance.onerror = () => setSpeakingKey((curr) => (curr === key ? null : curr));
      setSpeakingKey(key);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeakingKey(null);
    }
  };

  const scrollHandBy = (offset: number) => {
    handScrollRef.current?.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const renderChronicleFilters = (compact: boolean = false) => (
    <div
      className={`${
        compact ? 'px-4 py-2.5' : 'px-5 py-3'
      } border-b border-amber-100 bg-amber-50/50 flex flex-wrap items-center justify-between gap-2`}
    >
      <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-0.5">
        <button
          type="button"
          onClick={() => setSelectedRoundFilter('all')}
          className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            selectedRoundFilter === 'all'
              ? 'bg-[#2D221E] text-white'
              : 'bg-white text-[#5C4D45] border border-amber-200 hover:bg-amber-100/60'
          }`}
        >
          Tất cả
        </button>
        {availableRoundNumbers.map((rNum) => (
          <button
            key={rNum}
            type="button"
            onClick={() => setSelectedRoundFilter(rNum)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono tabular-nums whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedRoundFilter === rNum
                ? 'bg-amber-400 text-[#2D221E]'
                : 'bg-white text-[#5C4D45] border border-amber-200 hover:bg-amber-100/60'
            }`}
          >
            R{rNum}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setRoundSortDesc((v) => !v)}
          className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-xs font-semibold text-[#4A3B34] hover:bg-amber-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          {roundSortDesc ? 'Mới nhất trước' : 'Từ Round 1'}
        </button>
        {speechSupported && visibleRounds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const fullScript = visibleRounds
                .map(
                  (grp) =>
                    `Round ${grp.round}. ${grp.entries.map((e) => e.text).join('. ')}`
                )
                .join('. ');
              toggleSpeakText('all', fullScript);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              speakingKey === 'all'
                ? 'bg-rose-500 text-white'
                : 'bg-emerald-500 hover:bg-emerald-600 text-white'
            }`}
          >
            {speakingKey === 'all' ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                <span>Dừng</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span>{compact ? 'Đọc' : 'Đọc toàn bộ'}</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );

  const renderChronicleTimeline = (compact: boolean = false) => (
    <div className={`flex-1 overflow-y-auto ${compact ? 'px-4 py-3 space-y-4' : 'px-5 py-4 space-y-6'}`}>
      {visibleRounds.length === 0 && (
        <div className="py-10 text-center text-xs sm:text-sm text-[#6B5B53]">
          Chưa có lá chức năng hay sự kiện bom nào được ghi nhận.
        </div>
      )}

      {visibleRounds.map((grp, groupIdx) => {
        const roundKey = `round-${grp.round}`;
        const roundSpeech = `Round ${grp.round}. ${grp.entries.map((e) => e.text).join('. ')}`;

        return (
          <section
            key={grp.round}
            className={groupIdx > 0 ? (compact ? 'pt-4 border-t border-amber-200/80' : 'pt-5 border-t border-amber-200/80') : ''}
          >
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#2D221E]">
                <span>Round {grp.round}</span>
                <span aria-hidden="true" className="text-[#8D7B71]">·</span>
                <span className="text-xs font-medium text-[#6B5B53] tabular-nums">
                  {grp.entries.length} diễn biến
                </span>
              </div>
              {speechSupported && (
                <button
                  type="button"
                  onClick={() => toggleSpeakText(roundKey, roundSpeech)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-semibold text-[#4A3B34] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {speakingKey === roundKey ? (
                    <>
                      <Square className="w-2.5 h-2.5 fill-current text-rose-600" />
                      <span>Dừng</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3 text-amber-700" />
                      <span>{compact ? `Đọc R${grp.round}` : `Đọc Round ${grp.round}`}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <ol className="space-y-1.5">
              {grp.entries.map((entry, idx) => (
                <li
                  key={entry.id}
                  className={`flex items-baseline gap-2 leading-relaxed ${
                    compact ? 'text-xs' : 'text-xs sm:text-sm gap-3'
                  }`}
                >
                  <span className="w-5 text-right font-mono text-[11px] tabular-nums text-[#8D7B71] shrink-0">
                    {idx + 1}.
                  </span>
                  <span
                    className={`flex-1 font-medium ${
                      entry.tone === 'danger' || entry.tone === 'nope'
                        ? 'text-rose-600 font-semibold'
                        : entry.tone === 'success'
                        ? 'text-emerald-700 font-semibold'
                        : entry.tone === 'action'
                        ? 'text-[#2D221E]'
                        : 'text-[#5C4D45]'
                    }`}
                  >
                    {entry.text}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-[#8D7B71] shrink-0">
                    {new Date(entry.timestamp).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );

  return (
    <div
      className={`relative h-screen w-full overflow-hidden flex bg-[linear-gradient(135deg,#FFF8E6_0%,#FFF0F4_50%,#E8FAF1_100%)] text-[#2D221E] ${
        boomShake ? 'animate-boom-shake' : ''
      }`}
    >
      {/* Left Playfield Column */}
      <div className="relative flex-1 min-w-0 h-full flex flex-col justify-between">
      {/* Bright Cozy Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-20 left-1/4 w-96 h-96 rounded-full bg-amber-200/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-10 right-1/4 w-96 h-96 rounded-full bg-rose-200/35 blur-3xl"
      />

      {/* TOP PERIMETER: Room controls + Opponents */}
      <header className="relative z-20 px-4 sm:px-6 pt-3 pb-2 flex items-start justify-between gap-4">
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <CatLogo size={40} />
          <div className="flex flex-col text-xs text-[#6B5B53]">
            <span className="font-extrabold text-sm text-[#2D221E] font-[family-name:var(--font-display)]">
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
                className={`flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border-2 transition-transform duration-150 text-left shadow-xs ${
                  !opp.alive
                    ? 'bg-stone-100/80 border-stone-200 opacity-60'
                    : isTargeted
                    ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-300 scale-[1.03]'
                    : isTurn
                    ? 'bg-amber-50 border-amber-400 shadow-[0_6px_18px_rgba(245,158,11,0.22)]'
                    : 'bg-white/95 border-amber-200/80'
                } ${selectableTarget ? 'cursor-pointer hover:-translate-y-0.5' : 'cursor-default'}`}
              >
                <AvatarCat index={opp.avatarIndex} alive={opp.alive} size={38} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#2D221E] max-w-[125px] truncate">
                    <span className="truncate">{opp.name}</span>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[#6B5B53]">
                    {!opp.alive ? (
                      <span className="text-rose-600 font-bold">Đã nổ</span>
                    ) : (
                      <>
                        <span>{opp.cardCount} lá</span>
                        {isTurn && (
                          <span className="text-amber-700 font-bold">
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
            onClick={() => {
              if (showLogs) stopSpeech();
              setShowLogs((v) => !v);
            }}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/90 border border-amber-200 text-xs font-bold text-[#2D221E] shadow-xs hover:bg-amber-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Đọc diễn biến theo Round"
            aria-label="Mở diễn biến trận đấu theo round"
          >
            <History className="w-4 h-4 text-amber-700" />
            <span className="hidden sm:inline">Diễn biến</span>
            <span className="font-mono tabular-nums text-rose-600">R{state.currentRound}</span>
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            className="p-2 rounded-xl bg-white/90 border border-amber-200 text-[#2D221E] shadow-xs hover:bg-amber-50 transition-colors cursor-pointer"
            title="Luật chơi"
            aria-label="Xem luật chơi"
          >
            <BookOpen className="w-4 h-4 text-rose-500" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-xl bg-white/90 border border-amber-200 text-[#2D221E] shadow-xs hover:bg-amber-50 transition-colors cursor-pointer"
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          {isHost && (
            <button
              type="button"
              onClick={onCloseRoom}
              className="p-2 rounded-xl bg-rose-50 border border-rose-300 text-rose-700 shadow-xs hover:bg-rose-100 transition-colors cursor-pointer"
              title="Hủy phòng"
              aria-label="Hủy phòng"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onLeaveRoom}
            className="p-2 rounded-xl bg-white/90 border border-amber-200 text-rose-600 shadow-xs hover:bg-rose-50 transition-colors cursor-pointer"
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
              className={`text-sm font-bold ${
                state.lastEventBanner.tone === 'danger'
                  ? 'text-rose-600'
                  : state.lastEventBanner.tone === 'nope'
                  ? 'text-rose-600'
                  : state.lastEventBanner.tone === 'success'
                  ? 'text-emerald-700'
                  : 'text-amber-800'
              }`}
            >
              {state.lastEventBanner.text}
            </p>
          ) : (
            <p className="text-sm font-semibold text-[#6B5B53]">
              {currentTurnPlayer
                ? `Lượt của ${currentTurnPlayer.name}`
                : 'Đang chuẩn bị bàn chơi...'}
            </p>
          )}
        </div>

        {/* Draw Pile & Discard Pile inside soft pastel table ring */}
        <div className="flex items-center justify-center gap-8 sm:gap-14 px-8 sm:px-12 py-5 rounded-[36px] bg-white/60 border-2 border-amber-200/70 shadow-[0_12px_30px_rgba(180,130,90,0.08)]">
          {/* Draw Deck */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              {state.deckCount > 2 && (
                <div className="pointer-events-none absolute -top-1.5 -left-1.5 w-32 sm:w-36 h-44 sm:h-48 rounded-2xl bg-rose-200 border-2 border-rose-300 opacity-90" />
              )}
              <CardBack
                size="md"
                active={isMyTurn}
                onClick={handleDrawClick}
                label={isMyTurn ? 'NHẤP RÚT BÀI' : 'XẤP BÀI RÚT'}
              />
            </div>
            <div className="text-center text-xs font-mono tabular-nums text-[#5C4D45]">
              <span className="font-bold text-[#2D221E]">Round {state.currentRound}</span>
              <span aria-hidden="true"> · </span>
              <span>Còn {state.deckCount} lá</span>
              <span aria-hidden="true"> · </span>
              <span className={explosionChancePct >= 30 ? 'text-rose-600 font-bold' : 'text-amber-700 font-bold'}>
                {state.explodingKittensRemaining} Mèo Nổ ({explosionChancePct}%)
              </span>
            </div>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-2">
            {lastDiscard ? (
              <div key={lastDiscard.id} className="animate-card-enter">
                <CardVisual
                  type={lastDiscard.type}
                  size="md"
                  showOverlayOnHover
                  onMouseEnter={() => setHoveredType(lastDiscard.type)}
                  onMouseLeave={() => setHoveredType(null)}
                />
              </div>
            ) : (
              <div className="w-32 sm:w-36 h-44 sm:h-48 rounded-2xl border-2 border-dashed border-amber-300/80 bg-white/50 flex items-center justify-center text-xs font-medium text-[#8D7B71] text-center px-3">
                Chồng bài bỏ trống
              </div>
            )}
            <div className="text-xs font-mono tabular-nums text-[#6B5B53]">
              Bài đã đánh: {state.discardPile.length}
            </div>
          </div>
        </div>

        {/* Reaction Window Bar (Nope!) */}
        {reaction && (
          <div className="w-full max-w-lg rounded-2xl bg-white border-2 border-rose-300 px-5 py-3.5 shadow-xl space-y-2.5 animate-card-enter">
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs sm:text-sm font-semibold text-[#2D221E]">
                {reaction.nopeCount % 2 === 1 ? (
                  <span>
                    <strong className="text-rose-600">{reaction.lastNoperName}</strong> đang CHẶN{' '}
                    {reaction.actionLabel}!
                  </span>
                ) : reaction.nopeCount > 0 ? (
                  <span>
                    <strong className="text-amber-700">{reaction.lastNoperName}</strong> lật kèo!{' '}
                    {reaction.actionLabel} có hiệu lực lại!
                  </span>
                ) : (
                  <span>
                    <strong>{reaction.actorName}</strong> vừa đánh{' '}
                    <strong className="text-amber-700">{reaction.actionLabel}</strong>
                    {reaction.targetName ? ` → ${reaction.targetName}` : ''}
                  </span>
                )}
              </div>
              <span className="text-xs font-mono tabular-nums text-rose-600 font-bold shrink-0">
                {(pendingRemainingMs / 1000).toFixed(1)}s
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-rose-100 overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-[width] duration-75"
                style={{ width: `${pendingPct}%` }}
              />
            </div>

            {canINope && myNopeCard && (
              <div className="flex items-center justify-end gap-2 pt-1">
                {!iPassedReaction && reaction.nopeCount === 0 && (
                  <button
                    type="button"
                    onClick={onPassReaction}
                    className="px-3.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-[#4A3B34] transition-colors cursor-pointer"
                  >
                    Cho qua
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onPlayNope(myNopeCard.id)}
                  className="px-4 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-xs font-bold text-white shadow cursor-pointer"
                >
                  CHẶN ĐỨNG! (Nope)
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* BOTTOM PERIMETER: Floating Hover Info + Player Action Bar + Hand */}
      <section className="relative z-20 px-4 sm:px-6 pb-3 pt-2 bg-gradient-to-t from-white/95 via-white/80 to-transparent">
        {/* Floating Card Hover Info Bubble (Only appears when hovering a card) */}
        <div className="mx-auto max-w-2xl h-10 mb-1 flex items-center justify-center pointer-events-none">
          {hoverMeta && (
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-2xl bg-[#2D221E] text-white shadow-lg animate-card-enter max-w-full">
              <span
                className="font-extrabold text-xs sm:text-sm shrink-0"
                style={{ color: hoverMeta.accentHex === '#475569' ? '#CBD5E1' : '#FDE68A' }}
              >
                {hoverMeta.name}
              </span>
              <span aria-hidden="true" className="text-white/40">·</span>
              <span className="text-xs text-amber-50/95 truncate">{hoverMeta.shortDesc}</span>
            </div>
          )}
        </div>

        {/* Status & Controls Strip */}
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-3 mb-1">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarCat index={me?.avatarIndex ?? 0} alive={me?.alive ?? true} size={38} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-bold text-[#2D221E]">
                <span className="truncate">{me?.name ?? 'Bạn'}</span>
                {!me?.alive ? (
                  <span className="text-xs font-bold text-rose-600">· Đã bị loại</span>
                ) : isMyTurn ? (
                  <span className="text-xs font-bold text-amber-700">
                    · Lượt của bạn{state.turnsRemaining > 1 ? ` (còn ${state.turnsRemaining} lượt)` : ''}
                  </span>
                ) : (
                  <span className="text-xs font-medium text-[#6B5B53]">· Đang chờ lượt</span>
                )}
              </div>
              <div className="text-xs text-[#6B5B53] truncate">
                {canINope
                  ? 'Nhấp lá Chặn Đứng trên tay hoặc nút CHẶN ĐỨNG! để hủy hành động'
                  : selectedIds.length === 0 && handScrollState.overflowing
                  ? `Trên tay: ${state.myHand.length} lá · Cuộn chuột hoặc lướt ngang để xem toàn bộ bài`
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
                className="rounded-2xl bg-amber-50 border-2 border-amber-400 px-3 py-2 text-xs font-bold text-[#2D221E] focus:outline-none"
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
                className="px-3.5 py-2 rounded-2xl bg-white border border-stone-300 text-xs font-semibold text-[#4A3B34] hover:bg-stone-50 cursor-pointer whitespace-nowrap"
              >
                Bỏ chọn
              </button>
            )}

            {isMyTurn && selectionEvaluation.valid && (
              <button
                type="button"
                onClick={handleConfirmPlay}
                disabled={selectionEvaluation.needsTarget && !targetId}
                className="px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-[#2D221E] text-xs sm:text-sm font-extrabold shadow-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Đánh bài ({selectedIds.length})
              </button>
            )}

            {isMyTurn && (
              <button
                type="button"
                onClick={handleDrawClick}
                className="px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs sm:text-sm font-bold shadow-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Rút bài ({state.turnsRemaining})
              </button>
            )}
          </div>
        </div>

        {/* Player Hand (Horizontal Mouse-Wheel & Touch Swipe Scroller) */}
        <div className="relative mx-auto max-w-6xl">
          {handScrollState.canLeft && (
            <button
              type="button"
              onClick={() => scrollHandBy(-220)}
              aria-label="Cuộn sang trái xem thêm bài"
              className="hidden sm:flex absolute left-1 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-white/95 border border-amber-300 text-[#2D221E] shadow-md items-center justify-center hover:bg-amber-50 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          {handScrollState.canRight && (
            <button
              type="button"
              onClick={() => scrollHandBy(220)}
              aria-label="Cuộn sang phải xem thêm bài"
              className="hidden sm:flex absolute right-1 top-1/2 -translate-y-1/2 z-30 w-9 h-9 rounded-full bg-white/95 border border-amber-300 text-[#2D221E] shadow-md items-center justify-center hover:bg-amber-50 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          <div
            ref={handScrollRef}
            className="hand-scroll overflow-x-auto overflow-y-hidden touch-pan-x overscroll-x-contain pb-2 pt-5"
          >
            <div className="w-max mx-auto flex items-end gap-2 sm:gap-2.5 px-4 sm:px-8">
              {state.myHand.map((card) => {
                const isSelected = selectedIds.includes(card.id);
                const meta = CARD_CATALOG[card.type];
                const isNopeReactable = Boolean(card.type === 'nope' && canINope);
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
                    highlight={isNopeReactable || (isStandAlonePlayable && selectedIds.length === 0)}
                    disabled={!isNopeReactable && !isMyTurn && !isSelected}
                    onMouseEnter={() => setHoveredType(card.type)}
                    onMouseLeave={() => setHoveredType((prev) => (prev === card.type ? null : prev))}
                    onClick={() => {
                      if (isNopeReactable) {
                        soundEngine.playNopeAlert();
                        onPlayNope(card.id);
                        return;
                      }
                      toggleCard(card.id);
                    }}
                  />
                );
              })}
              {state.myHand.length === 0 && (
                <div className="py-8 text-xs text-[#6B5B53]">Bạn không còn lá bài nào trên tay.</div>
              )}
            </div>
          </div>
        </div>
      </section>
      </div>

      {/* PERSISTENT DESKTOP SIDEBAR: ROUND-BY-ROUND MATCH CHRONICLE */}
      <aside
        aria-label="Diễn biến trận đấu theo Round"
        className="hidden lg:flex w-80 xl:w-[360px] shrink-0 h-full border-l border-amber-200/80 bg-[#FFFDF9]/90 backdrop-blur-sm flex-col relative z-20"
      >
        <div className="px-4 py-3.5 border-b border-amber-100 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#2D221E] font-[family-name:var(--font-display)] flex items-center gap-1.5">
              <History className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Diễn biến theo Round</span>
            </h2>
            <p className="text-[11px] text-[#6B5B53] tabular-nums mt-0.5">
              Round {state.currentRound} · {state.logs.length} sự kiện
            </p>
          </div>
        </div>
        {renderChronicleFilters(true)}
        {renderChronicleTimeline(true)}
      </aside>

      {/* ROUND-BY-ROUND MATCH CHRONICLE MODAL (Mobile/Tablet or Game-Over Review) */}
      {showLogs && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#2D221E]/45 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Diễn biến trận đấu theo Round"
        >
          <div className="w-full max-w-2xl max-h-[84vh] rounded-3xl bg-[#FFFDF9] border-2 border-amber-200 shadow-2xl flex flex-col overflow-hidden animate-card-enter">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-amber-100">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#2D221E] font-[family-name:var(--font-display)]">
                  Diễn biến trận đấu theo Round
                </h3>
                <p className="text-xs text-[#6B5B53] tabular-nums">
                  Round hiện tại: {state.currentRound} · {state.logs.length} sự kiện
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setShowLogs(false);
                }}
                className="p-2 rounded-xl text-[#6B5B53] hover:text-[#2D221E] hover:bg-amber-50 cursor-pointer"
                aria-label="Đóng diễn biến trận đấu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderChronicleFilters(false)}
            {renderChronicleTimeline(false)}
          </div>
        </div>
      )}

      {/* MODAL: SEE THE FUTURE */}
      {state.futurePeekCards && state.futurePeekCards.length > 0 && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2D221E]/45 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#FFFDF9] border-2 border-teal-300 p-6 shadow-2xl text-center space-y-4">
            <div className="flex items-center justify-center gap-2 text-teal-700 font-extrabold text-lg">
              <Sparkles className="w-5 h-5" />
              <span>Tiên Tri — 3 lá trên cùng xấp bài</span>
            </div>
            <p className="text-xs text-[#6B5B53]">
              Thứ tự từ trái sang phải là thứ tự rút bài tiếp theo. Rê chuột vào từng lá để xem công dụng.
            </p>
            <div className="flex items-center justify-center gap-3 sm:gap-4 pt-1">
              {state.futurePeekCards.map((c, idx) => (
                <div key={c.id} className="flex flex-col items-center gap-1.5">
                  <span className="text-xs font-mono font-bold text-amber-700">
                    {idx === 0 ? 'Tiếp theo (#1)' : `#${idx + 1}`}
                  </span>
                  <CardVisual type={c.type} size="sm" showOverlayOnHover />
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={onDismissFuture}
              className="mt-2 px-6 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-sm font-bold text-white cursor-pointer"
            >
              Đã ghi nhớ
            </button>
          </div>
        </div>
      )}

      {/* MODAL: DEFUSE PLACEMENT */}
      {pending?.kind === 'defuse_placement' && pending.playerId === state.myPlayerId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2D221E]/45 p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#FFFDF9] border-2 border-emerald-400 p-6 shadow-2xl space-y-4 text-center">
            <div className="flex items-center justify-center gap-2 text-emerald-700 font-extrabold text-lg">
              <ShieldAlert className="w-5 h-5" />
              <span>Gỡ Bom thành công!</span>
            </div>
            <p className="text-sm text-[#4A3B34]">
              Hãy bí mật giấu lại lá <strong>Mèo Nổ</strong> vào xấp bài rút ({pending.deckSize} lá).{' '}
              <span className="font-mono tabular-nums font-bold text-amber-700">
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
                  className="px-3.5 py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-500 hover:text-white border border-emerald-300 text-xs sm:text-sm font-bold text-emerald-900 transition-colors cursor-pointer"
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2D221E]/45 p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-[#FFFDF9] border-2 border-violet-300 p-6 shadow-2xl space-y-4 text-center">
            <h3 className="text-lg font-extrabold text-violet-800">
              {pending.actorName} dùng Xin Xỏ nhắm vào bạn!
            </h3>
            <p className="text-sm text-[#4A3B34]">
              Rê chuột để xem và chọn 1 lá bài trên tay đưa cho họ.{' '}
              <span className="font-mono tabular-nums font-bold text-amber-700">
                ({(pendingRemainingMs / 1000).toFixed(0)}s)
              </span>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 max-h-72 overflow-y-auto py-2">
              {state.myHand.map((c) => (
                <CardVisual
                  key={c.id}
                  type={c.type}
                  size="sm"
                  showOverlayOnHover
                  onClick={() => onFavorSelect(c.id)}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: THREE OF A KIND DEMAND */}
      {pending?.kind === 'three_pair_pick' && pending.actorId === state.myPlayerId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2D221E]/45 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#FFFDF9] border-2 border-amber-300 p-6 shadow-2xl space-y-4 text-center">
            <h3 className="text-lg font-extrabold text-[#2D221E]">
              Bộ ba! Chọn tên lá bài muốn lấy từ {pending.targetName}
            </h3>
            <p className="text-xs text-[#6B5B53] font-mono tabular-nums">
              Thời gian còn lại: {(pendingRemainingMs / 1000).toFixed(0)}s
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMANDABLE_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onThreePairDemand(t)}
                  className="px-3 py-2.5 rounded-2xl bg-amber-50 hover:bg-amber-400 border border-amber-200 text-xs font-bold text-[#2D221E] transition-colors cursor-pointer"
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2D221E]/45 p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-[#FFFDF9] border-2 border-amber-300 p-6 shadow-2xl space-y-4 text-center">
            <h3 className="text-lg font-extrabold text-[#2D221E]">
              Bộ 5 lá khác loại! Chọn 1 lá từ chồng bài bỏ
            </h3>
            <p className="text-xs text-[#6B5B53] font-mono tabular-nums">
              Thời gian còn lại: {(pendingRemainingMs / 1000).toFixed(0)}s
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 max-h-72 overflow-y-auto py-2">
              {pending.availableCards.map((c) => (
                <CardVisual
                  key={c.id}
                  type={c.type}
                  size="sm"
                  showOverlayOnHover
                  onClick={() => onFiveComboTake(c.id)}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: GAME OVER */}
      {state.status === 'GAME_OVER' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D221E]/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#FFFDF9] border-2 border-amber-300 p-7 shadow-2xl text-center space-y-5 animate-card-enter">
            <div className="flex justify-center">
              <CatLogo size={80} />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-[#2D221E] font-[family-name:var(--font-display)]">
                {winner?.id === state.myPlayerId
                  ? 'Bạn đã chiến thắng!'
                  : `${winner?.name ?? 'Người chơi'} chiến thắng!`}
              </h2>
              <p className="mt-1.5 text-sm text-[#6B5B53]">
                Sống sót cuối cùng qua {state.currentRound} round · {state.discardPile.length} lá bài đã đánh.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedRoundFilter('all');
                setRoundSortDesc(false);
                setShowLogs(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs sm:text-sm font-bold text-[#2D221E] transition-colors cursor-pointer"
            >
              <History className="w-4 h-4 text-amber-700" />
              <span>Đọc diễn biến trận đấu theo Round</span>
            </button>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              {isHost ? (
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#2D221E] font-extrabold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Chơi ván mới</span>
                </button>
              ) : (
                <div className="flex-1 py-3 px-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-medium text-[#6B5B53]">
                  Chờ chủ phòng bắt đầu ván mới...
                </div>
              )}
              {isHost && (
                <button
                  type="button"
                  onClick={onCloseRoom}
                  className="px-4 py-3 rounded-2xl bg-rose-100 hover:bg-rose-200 text-sm font-bold text-rose-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Hủy phòng
                </button>
              )}
              <button
                type="button"
                onClick={onLeaveRoom}
                className="px-4 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-sm font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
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
