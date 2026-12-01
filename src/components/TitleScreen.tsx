import React, { useEffect, useState } from 'react';
import { BookOpen, RefreshCw, Users, Volume2, VolumeX } from 'lucide-react';
import { TABLE_BACKDROP_URL } from '../lib/cardArtwork.ts';
import type { RoomSummary } from '../shared/types.ts';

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
    const timer = setInterval(fetchRooms, 6000);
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
    <div className="relative min-h-screen w-full overflow-x-hidden flex flex-col justify-between bg-[#081C16]">
      <img
        src={TABLE_BACKDROP_URL}
        alt=""
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 w-full h-full object-cover opacity-55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,28,22,0.58)_0%,rgba(5,16,12,0.94)_85%)]"
      />

      {/* Minimal Perimeter Utility Bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-4">
        <div className="text-xs font-medium text-emerald-200/80">
          {connected ? 'Máy chủ sẵn sàng' : 'Đang kết nối máy chủ...'}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F2920]/85 border border-emerald-700/50 text-sm font-medium text-emerald-100 hover:bg-emerald-900/80 transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4" />
            <span>Luật chơi</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2.5 rounded-lg bg-[#0F2920]/85 border border-emerald-700/50 text-emerald-100 hover:bg-emerald-900/80 transition-colors cursor-pointer"
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-5xl px-6 py-4 flex-1 flex flex-col justify-center">
        {/* Title Lockup over calm negative space */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="flex items-center gap-3 mb-3">
            <svg viewBox="0 0 64 64" className="w-12 h-12 text-amber-400 shrink-0" aria-hidden="true">
              <circle cx="32" cy="36" r="21" fill="#DC2626" stroke="#FAF8F4" strokeWidth="2.5" />
              <path d="M21 23L23 12L30 18H34L41 12L43 23" fill="#1C1917" stroke="#FAF8F4" strokeWidth="2" strokeLinejoin="round" />
              <circle cx="26" cy="34" r="2.6" fill="#FAF8F4" />
              <circle cx="38" cy="34" r="2.6" fill="#FAF8F4" />
              <path d="M28 42Q32 45 36 42" stroke="#FAF8F4" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <path d="M46 16L54 8" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
              <circle cx="55" cy="7" r="3" fill="#FDE047" />
            </svg>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#FAF8F4] font-[family-name:var(--font-display)] text-balance">
              Mèo Nổ Trực Tuyến
            </h1>
          </div>
          <p className="max-w-xl text-sm sm:text-base text-emerald-100/80">
            Đấu trí nhiều người chơi thời gian thực: né Mèo Nổ, tung Chặn Đứng đúng lúc và ép đối thủ rút trúng bom.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-5 mx-auto w-full max-w-2xl rounded-xl bg-red-950/90 border border-red-500/50 px-4 py-3 text-sm text-red-100 text-center">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Panel: Player Identity + Create / Join */}
          <div className="lg:col-span-7 rounded-2xl bg-[#0D251D]/92 border border-emerald-700/45 p-6 shadow-2xl flex flex-col justify-between gap-6">
            <div>
              <label htmlFor="player-name" className="block text-xs font-semibold text-emerald-200 mb-1.5">
                Tên hiển thị của bạn
              </label>
              <input
                id="player-name"
                type="text"
                maxLength={22}
                value={playerName}
                onChange={(e) => persistName(e.target.value)}
                placeholder="Nhập biệt danh (ví dụ: Mèo Đen)"
                className="w-full rounded-xl bg-[#071611] border border-emerald-700/60 px-4 py-2.5 text-sm text-white placeholder:text-emerald-200/35 focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Join by Code */}
            <form onSubmit={handleJoinSubmit} className="pt-4 border-t border-emerald-800/60 space-y-2.5">
              <label htmlFor="room-code-input" className="block text-xs font-semibold text-emerald-200">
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
                  className="flex-1 rounded-xl bg-[#071611] border border-emerald-700/60 px-4 py-2.5 text-sm font-mono uppercase tracking-widest text-amber-200 placeholder:text-emerald-200/35 placeholder:normal-case placeholder:tracking-normal focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={!connected || joinCode.trim().length < 4}
                  className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-45 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Vào phòng
                </button>
              </div>
            </form>

            {/* Create New Room */}
            <form onSubmit={handleCreateSubmit} className="pt-4 border-t border-emerald-800/60 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#FAF8F4]">Tạo bàn chơi mới</span>
                <label className="inline-flex items-center gap-2 text-xs text-emerald-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                    className="rounded accent-amber-500"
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
                  className="sm:col-span-2 rounded-xl bg-[#071611] border border-emerald-700/60 px-3.5 py-2.5 text-sm text-white placeholder:text-emerald-200/35 focus:outline-none focus:border-amber-400"
                />
                <select
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  aria-label="Số người chơi tối đa"
                  className="rounded-xl bg-[#071611] border border-emerald-700/60 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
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
                className="w-full py-3 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-[#1C1917] font-bold text-base shadow-lg transition-colors cursor-pointer"
              >
                Tạo phòng mới
              </button>
            </form>
          </div>

          {/* Right Panel: Public Rooms */}
          <div className="lg:col-span-5 rounded-2xl bg-[#0D251D]/92 border border-emerald-700/45 p-6 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#FAF8F4] flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" />
                <span>Phòng đang mở</span>
              </h2>
              <button
                type="button"
                onClick={fetchRooms}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-200 hover:text-white hover:bg-emerald-800/50 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
                <span>Làm mới</span>
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto max-h-72 pr-1">
              {publicRooms.length === 0 ? (
                <div className="h-44 rounded-xl border border-dashed border-emerald-800/80 flex flex-col items-center justify-center text-center px-4">
                  <p className="text-sm font-medium text-emerald-100/75">Chưa có bàn công khai nào đang mở</p>
                  <p className="text-xs text-emerald-200/50 mt-1">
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
                      className="flex items-center justify-between gap-3 rounded-xl bg-[#071611] border border-emerald-800/70 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{rm.name}</div>
                        <div className="text-xs text-emerald-200/70 font-mono tabular-nums mt-0.5">
                          {rm.code} · {rm.playerCount}/{rm.maxPlayers} người ·{' '}
                          {playing ? 'Đang đấu' : 'Đang chờ'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!connected || full || playing}
                        onClick={() => onJoinRoom(rm.code, resolvedName)}
                        className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-emerald-900 disabled:text-emerald-400/60 text-xs font-bold text-[#1C1917] transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
      <footer className="relative z-10 px-6 py-3 text-center text-xs text-emerald-200/65">
        Nhấp chọn lá bài để đánh · Ghép 2, 3 lá giống nhau hoặc 5 lá khác nhau · Nhấn Rút bài để kết thúc lượt
      </footer>
    </div>
  );
};
