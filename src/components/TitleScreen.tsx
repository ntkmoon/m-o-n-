import React, { useEffect, useState } from 'react';
import { BookOpen, RefreshCw, Users, Volume2, VolumeX } from 'lucide-react';
import type { RoomSummary } from '../shared/types.ts';
import { CatLogo } from './CatLogo.tsx';

interface TitleScreenProps {
  initialRoomCode: string;
  connected: boolean;
  errorMsg: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onCreateRoom: (playerName: string, roomName: string, maxPlayers: number, isPrivate: boolean) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  initialRoomCode,
  connected,
  errorMsg,
  muted,
  onToggleMute,
  onOpenRules,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return window.localStorage.getItem('meono_player_name') || '';
    } catch {
      return '';
    }
  });
  const [roomName, setRoomName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [isPrivate, setIsPrivate] = useState(false);
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [publicRooms, setPublicRooms] = useState<RoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const fetchRooms = async () => {
    setLoadingRooms(true);
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = (await res.json()) as { rooms?: RoomSummary[] };
        setPublicRooms(Array.isArray(data.rooms) ? data.rooms : []);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    fetchRooms();
    const timer = setInterval(fetchRooms, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (initialRoomCode) {
      setJoinCode(initialRoomCode);
    }
  }, [initialRoomCode]);

  const persistName = (val: string) => {
    setPlayerName(val);
    try {
      window.localStorage.setItem('meono_player_name', val);
    } catch {
      // Ignore storage error
    }
  };

  const resolvedName = playerName.trim() || 'Mèo Thủ';

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateRoom(resolvedName, roomName.trim(), maxPlayers, isPrivate);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    onJoinRoom(joinCode.trim().toUpperCase(), resolvedName);
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden flex flex-col justify-between bg-[linear-gradient(135deg,#FFF8E6_0%,#FFEFF3_52%,#E9FBF2_100%)] text-[#2D221E]">
      {/* Soft pastel sky/peach ambient accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-amber-200/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/3 -right-24 w-96 h-96 rounded-full bg-rose-200/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-24 left-1/3 w-96 h-96 rounded-full bg-emerald-200/40 blur-3xl"
      />

      {/* Minimal Perimeter Utility Bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-4">
        <div className="text-xs font-semibold text-[#6B5B53]">
          {connected ? 'Máy chủ sẵn sàng' : 'Đang kết nối máy chủ...'}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/90 border border-amber-200 text-sm font-semibold text-[#2D221E] shadow-xs hover:bg-amber-50 transition-colors cursor-pointer whitespace-nowrap"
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

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-5xl px-6 py-4 flex-1 flex flex-col justify-center">
        {/* Title Lockup with Cute Cat Mascot */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="flex flex-col sm:flex-row items-center gap-4 mb-2">
            <CatLogo size={88} />
            <div className="text-center sm:text-left">
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#2D221E] font-[family-name:var(--font-display)] text-balance">
                Mèo Nổ Trực Tuyến
              </h1>
              <p className="mt-1.5 max-w-lg text-sm sm:text-base text-[#6B5B53]">
                Đấu trí cùng hội bạn hoặc luyện tập với Bot: né Mèo Nổ, tung Chặn Đứng và giữ mạng đến cuối cùng!
              </p>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-5 mx-auto w-full max-w-2xl rounded-2xl bg-rose-50 border border-rose-300 px-4 py-3 text-sm font-medium text-rose-800 text-center shadow-xs">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Panel: Player Identity + Create / Join */}
          <div className="lg:col-span-7 rounded-3xl bg-white/95 border-2 border-amber-200/80 p-6 shadow-[0_14px_34px_rgba(180,130,90,0.12)] flex flex-col justify-between gap-6">
            <div>
              <label htmlFor="player-name" className="block text-xs font-bold text-[#6B5B53] mb-1.5">
                Tên hiển thị của bạn
              </label>
              <input
                id="player-name"
                type="text"
                maxLength={22}
                value={playerName}
                onChange={(e) => persistName(e.target.value)}
                placeholder="Nhập biệt danh (ví dụ: Mèo Béo)"
                className="w-full rounded-2xl bg-[#FFFDF8] border-2 border-amber-200/80 px-4 py-2.5 text-sm font-medium text-[#2D221E] placeholder:text-[#A8968B] focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Join by Code */}
            <form onSubmit={handleJoinSubmit} className="pt-4 border-t border-amber-100 space-y-2.5">
              <label htmlFor="room-code-input" className="block text-xs font-bold text-[#6B5B53]">
                Tham gia nhanh bằng mã phòng
              </label>
              <div className="flex gap-2.5">
                <input
                  id="room-code-input"
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Mã 6 ký tự (VD: K7M9P2)"
                  className="flex-1 rounded-2xl bg-[#FFFDF8] border-2 border-amber-200/80 px-4 py-2.5 text-sm font-mono font-bold uppercase tracking-widest text-rose-600 placeholder:text-[#A8968B] placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={!connected || joinCode.trim().length < 4}
                  className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-45 text-sm font-bold text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Vào phòng
                </button>
              </div>
            </form>

            {/* Create New Room */}
            <form onSubmit={handleCreateSubmit} className="pt-4 border-t border-amber-100 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-[#2D221E]">Tạo bàn chơi mới</span>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#6B5B53] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                    className="rounded accent-rose-500"
                  />
                  <span>Phòng riêng tư</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  maxLength={32}
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="Tên bàn (tùy chọn)"
                  className="sm:col-span-2 rounded-2xl bg-[#FFFDF8] border-2 border-amber-200/80 px-3.5 py-2.5 text-sm text-[#2D221E] placeholder:text-[#A8968B] focus:outline-none focus:border-amber-400"
                />
                <select
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  aria-label="Số người chơi tối đa"
                  className="rounded-2xl bg-[#FFFDF8] border-2 border-amber-200/80 px-3 py-2.5 text-sm font-medium text-[#2D221E] focus:outline-none focus:border-amber-400"
                >
                  <option value={2}>2 người chơi</option>
                  <option value={3}>3 người chơi</option>
                  <option value={4}>4 người chơi</option>
                  <option value={5}>5 người chơi</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={!connected}
                className="w-full py-3 px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-[#2D221E] font-extrabold text-base shadow-[0_6px_16px_rgba(245,158,11,0.3)] transition-colors cursor-pointer"
              >
                Tạo phòng mới
              </button>
            </form>
          </div>

          {/* Right Panel: Public Rooms */}
          <div className="lg:col-span-5 rounded-3xl bg-white/95 border-2 border-rose-200/80 p-6 shadow-[0_14px_34px_rgba(180,130,90,0.12)] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold text-[#2D221E] flex items-center gap-2">
                <Users className="w-4 h-4 text-rose-500" />
                <span>Phòng đang mở</span>
              </h2>
              <button
                type="button"
                onClick={fetchRooms}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#6B5B53] hover:text-[#2D221E] hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
                <span>Làm mới</span>
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto max-h-72 pr-1">
              {publicRooms.length === 0 ? (
                <div className="h-44 rounded-2xl border-2 border-dashed border-rose-200 bg-rose-50/40 flex flex-col items-center justify-center text-center px-4">
                  <p className="text-sm font-semibold text-[#6B5B53]">Chưa có bàn công khai nào đang mở</p>
                  <p className="text-xs text-[#8D7B71] mt-1">
                    Hãy tạo phòng mới rồi chia sẻ mã phòng cho bạn bè cùng tham gia.
                  </p>
                </div>
              ) : (
                publicRooms.map((rm) => {
                  const full = rm.playerCount >= rm.maxPlayers;
                  const playing = rm.status !== 'LOBBY';
                  return (
                    <div
                      key={rm.code}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFFDF8] border border-amber-200 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#2D221E] truncate">{rm.name}</div>
                        <div className="text-xs text-[#6B5B53] font-mono tabular-nums mt-0.5">
                          {rm.code} · {rm.playerCount}/{rm.maxPlayers} người ·{' '}
                          {playing ? 'Đang đấu' : 'Đang chờ'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!connected || full || playing}
                        onClick={() => onJoinRoom(rm.code, resolvedName)}
                        className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-stone-200 disabled:text-stone-400 text-xs font-extrabold text-[#2D221E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {playing ? 'Đang đấu' : full ? 'Đầy' : 'Tham gia'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Single flat control-hint line */}
      <footer className="relative z-10 px-6 py-3 text-center text-xs font-medium text-[#6B5B53]">
        Rê chuột vào lá bài để xem tên & công dụng · Nhấp chọn lá bài để đánh · Nhấn Rút bài để kết thúc lượt
      </footer>
    </div>
  );
};
