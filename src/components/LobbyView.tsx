import React, { useState } from 'react';
import { BookOpen, Bot, Check, Copy, Crown, Link2, LogOut, Trash2, UserMinus, Volume2, VolumeX } from 'lucide-react';
import { TABLE_BACKDROP_URL } from '../lib/cardArtwork.ts';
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
    <div className="relative min-h-screen w-full flex flex-col justify-between bg-[#081C16]">
      <img
        src={TABLE_BACKDROP_URL}
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 w-full h-full object-cover opacity-45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,rgba(12,42,32,0.62)_0%,rgba(5,16,12,0.95)_85%)]"
      />

      {/* Top Perimeter */}
      <div className="relative z-10 flex items-center justify-between px-6 py-4 gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLeaveRoom}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#102E24]/90 border border-emerald-600/45 text-sm font-medium text-emerald-100 hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Rời phòng</span>
          </button>

          {isHost && (
            <button
              type="button"
              onClick={onCloseRoom}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-rose-950/85 border border-rose-500/45 text-sm font-medium text-rose-200 hover:bg-rose-900 transition-colors cursor-pointer whitespace-nowrap"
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
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#102E24]/90 border border-emerald-600/45 text-sm font-medium text-emerald-100 hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-amber-300" />
            <span>Luật chơi</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2.5 rounded-2xl bg-[#102E24]/90 border border-emerald-600/45 text-emerald-100 hover:bg-emerald-800 transition-colors cursor-pointer"
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Lobby Centerpiece */}
      <main className="relative z-10 mx-auto w-full max-w-4xl px-6 py-4 flex-1 flex flex-col justify-center">
        <div className="rounded-3xl bg-[#0D271E]/92 border border-emerald-600/40 p-6 sm:p-8 shadow-2xl space-y-6">
          {/* Room Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-emerald-800/60">
            <div className="flex items-center gap-3.5">
              <CatLogo size={54} />
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#FFFDF7] font-[family-name:var(--font-display)]">
                  {state.roomName}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-emerald-200/80 tabular-nums">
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#071611] border border-amber-400/50 text-amber-300 font-mono font-bold text-sm tracking-widest hover:border-amber-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{state.roomCode}</span>
                {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={copyInviteLink}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-700/80 hover:bg-emerald-600 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-200" /> : <Link2 className="w-4 h-4" />}
                <span>{copiedLink ? 'Đã chép link' : 'Chép link mời'}</span>
              </button>
            </div>
          </div>

          {/* Seat Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {state.players.map((p) => (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 border ${
                  p.id === state.myPlayerId
                    ? 'bg-emerald-900/55 border-amber-400/75'
                    : 'bg-[#071611]/90 border-emerald-800/70'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarCat index={p.avatarIndex} size={42} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-white truncate">
                      <span className="truncate">{p.name}</span>
                      {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                    </div>
                    <div className="text-xs text-emerald-200/75">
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
                    className="p-2 rounded-xl text-emerald-300/70 hover:text-rose-300 hover:bg-rose-950/60 transition-colors cursor-pointer"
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
                className="flex items-center justify-center rounded-2xl px-4 py-3.5 border border-dashed border-emerald-700/70 text-xs text-emerald-200/50"
              >
                Chờ người chơi tham gia...
              </div>
            ))}
          </div>

          {/* Host Controls / Start */}
          <div className="pt-4 border-t border-emerald-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {isHost ? (
              <>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={state.maxPlayers}
                    onChange={(e) => onUpdateSettings(Number(e.target.value), state.isPrivate)}
                    aria-label="Số ghế tối đa"
                    className="rounded-2xl bg-[#071611] border border-emerald-700/60 px-3.5 py-2 text-xs font-medium text-white focus:outline-none focus:border-amber-400"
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
                    className="px-3.5 py-2 rounded-2xl bg-[#071611] border border-emerald-700/60 text-xs font-medium text-emerald-100 hover:border-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {state.isPrivate ? 'Đổi sang Công khai' : 'Đổi sang Riêng tư'}
                  </button>

                  {state.players.length < state.maxPlayers && (
                    <button
                      type="button"
                      onClick={onAddBot}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-emerald-800/80 hover:bg-emerald-700 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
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
                  className="px-7 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-[#1C1917] font-extrabold text-sm shadow-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Bắt đầu ván đấu
                </button>
              </>
            ) : (
              <div className="w-full text-center text-sm text-emerald-200/80 py-1">
                Đang chờ chủ phòng nhấn <strong>Bắt đầu ván đấu</strong>...
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-6 py-3 text-center text-xs text-emerald-200/60">
        Chia sẻ mã phòng {state.roomCode} hoặc link mời để bạn bè vào chung bàn · Tối thiểu 2 người chơi
      </footer>
    </div>
  );
};
