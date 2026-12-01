import React, { useState } from 'react';
import { BookOpen, Bot, Check, Copy, Crown, Link2, LogOut, Trash2, UserMinus, Volume2, VolumeX } from 'lucide-react';
import type { ClientGameState } from '../shared/types.ts';
import { AvatarCat } from './AvatarCat.tsx';
import { CatLogo } from './CatLogo.tsx';

interface LobbyViewProps {
  state: ClientGameState;
  muted: boolean;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onAddBot: () => void;
  onRemovePlayer: (playerId: string) => void;
  onUpdateSettings: (maxPlayers: number, isPrivate: boolean) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onCloseRoom: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  state,
  muted,
  onToggleMute,
  onOpenRules,
  onAddBot,
  onRemovePlayer,
  onUpdateSettings,
  onStartGame,
  onLeaveRoom,
  onCloseRoom,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const me = state.players.find((p) => p.id === state.myPlayerId);
  const isHost = Boolean(me?.isHost);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(state.roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const copyInviteLink = async () => {
    try {
      const url = `${window.location.origin}/?room=${state.roomCode}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const emptySeats = Math.max(0, state.maxPlayers - state.players.length);

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between bg-[linear-gradient(135deg,#FFF8E6_0%,#FFEFF3_52%,#E9FBF2_100%)] text-[#2D221E]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-amber-200/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 right-0 w-96 h-96 rounded-full bg-emerald-200/40 blur-3xl"
      />

      {/* Top Perimeter */}
      <div className="relative z-10 flex items-center justify-between px-6 py-4 gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLeaveRoom}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/90 border border-amber-200 text-sm font-semibold text-[#2D221E] shadow-xs hover:bg-amber-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Rời phòng</span>
          </button>

          {isHost && (
            <button
              type="button"
              onClick={onCloseRoom}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-rose-50 border border-rose-300 text-sm font-semibold text-rose-700 shadow-xs hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              <span>Hủy phòng</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/90 border border-amber-200 text-sm font-semibold text-[#2D221E] shadow-xs hover:bg-amber-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-rose-500" />
            <span>Luật chơi</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2.5 rounded-2xl bg-white/90 border border-amber-200 text-[#2D221E] shadow-xs hover:bg-amber-50 transition-colors cursor-pointer"
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Lobby Centerpiece */}
      <main className="relative z-10 mx-auto w-full max-w-4xl px-6 py-4 flex-1 flex flex-col justify-center">
        <div className="rounded-3xl bg-white/95 border-2 border-amber-200/80 p-6 sm:p-8 shadow-[0_14px_34px_rgba(180,130,90,0.14)] space-y-6">
          {/* Room Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-amber-100">
            <div className="flex items-center gap-3.5">
              <CatLogo size={56} />
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D221E] font-[family-name:var(--font-display)]">
                  {state.roomName}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-medium text-[#6B5B53] tabular-nums">
                  <span>Phòng chờ</span>
                  <span aria-hidden="true">·</span>
                  <span>{state.players.length}/{state.maxPlayers} người chơi</span>
                  <span aria-hidden="true">·</span>
                  <span>{state.isPrivate ? 'Riêng tư' : 'Công khai'}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyCode}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-800 font-mono font-bold text-sm tracking-widest hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{state.roomCode}</span>
                {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={copyInviteLink}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                <span>{copiedLink ? 'Đã chép link' : 'Chép link mời'}</span>
              </button>
            </div>
          </div>

          {/* Seat Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {state.players.map((p) => (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 border-2 ${
                  p.id === state.myPlayerId
                    ? 'bg-amber-50/90 border-amber-400'
                    : 'bg-[#FFFDF9] border-amber-200/70'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarCat index={p.avatarIndex} size={42} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-[#2D221E] truncate">
                      <span className="truncate">{p.name}</span>
                      {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                    </div>
                    <div className="text-xs font-medium text-[#6B5B53]">
                      {p.isBot
                        ? 'Bot luyện tập'
                        : p.id === state.myPlayerId
                        ? 'Bạn'
                        : p.connected
                        ? 'Sẵn sàng'
                        : 'Mất kết nối'}
                    </div>
                  </div>
                </div>

                {isHost && p.id !== state.myPlayerId && (
                  <button
                    type="button"
                    onClick={() => onRemovePlayer(p.id)}
                    className="p-2 rounded-xl text-[#8D7B71] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Mời ra khỏi phòng"
                    aria-label={`Mời ${p.name} ra khỏi phòng`}
                  >
                    <UserMinus className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}

            {Array.from({ length: emptySeats }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="flex items-center justify-center rounded-2xl px-4 py-3.5 border-2 border-dashed border-amber-200 bg-amber-50/30 text-xs font-medium text-[#8D7B71]"
              >
                Chờ người chơi tham gia...
              </div>
            ))}
          </div>

          {/* Host Controls / Start */}
          <div className="pt-4 border-t border-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {isHost ? (
              <>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={state.maxPlayers}
                    onChange={(e) => onUpdateSettings(Number(e.target.value), state.isPrivate)}
                    aria-label="Số ghế tối đa"
                    className="rounded-2xl bg-[#FFFDF8] border-2 border-amber-200 px-3.5 py-2 text-xs font-semibold text-[#2D221E] focus:outline-none focus:border-amber-400"
                  >
                    {[2, 3, 4, 5].map((n) => (
                      <option key={n} value={n} disabled={n < state.players.length}>
                        Tối đa {n} người
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => onUpdateSettings(state.maxPlayers, !state.isPrivate)}
                    className="px-3.5 py-2 rounded-2xl bg-[#FFFDF8] border-2 border-amber-200 text-xs font-semibold text-[#2D221E] hover:border-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {state.isPrivate ? 'Đổi sang Công khai' : 'Đổi sang Riêng tư'}
                  </button>

                  {state.players.length < state.maxPlayers && (
                    <button
                      type="button"
                      onClick={onAddBot}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>Thêm Bot</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onStartGame}
                  disabled={state.players.length < 2}
                  className="px-7 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-[#2D221E] font-extrabold text-sm shadow-[0_6px_16px_rgba(245,158,11,0.3)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Bắt đầu ván đấu
                </button>
              </>
            ) : (
              <div className="w-full text-center text-sm font-medium text-[#6B5B53] py-1">
                Đang chờ chủ phòng nhấn <strong>Bắt đầu ván đấu</strong>...
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-6 py-3 text-center text-xs font-medium text-[#6B5B53]">
        Chia sẻ mã phòng {state.roomCode} hoặc link mời để bạn bè vào chung bàn · Tối thiểu 2 người chơi
      </footer>
    </div>
  );
};
