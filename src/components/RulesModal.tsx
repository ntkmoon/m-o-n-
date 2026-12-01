import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { CARD_CATALOG, type CardType } from '../shared/types.ts';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

const RULE_ORDER: CardType[] = [
  'exploding_kitten',
  'defuse',
  'nope',
  'attack',
  'skip',
  'favor',
  'shuffle',
  'see_the_future',
];

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-title"
    >
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#0F2920] border border-emerald-700/50 text-[#FAF8F4] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#0F2920] border-b border-emerald-800/60">
          <h2 id="rules-title" className="text-xl font-bold tracking-tight font-[family-name:var(--font-display)]">
            Luật chơi Mèo Nổ Trực Tuyến
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-800/50 transition-colors cursor-pointer"
            aria-label="Đóng luật chơi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-sm leading-relaxed text-emerald-100/90">
          <section className="space-y-2">
            <h3 className="text-base font-bold text-amber-300">Nguyên tắc sinh tồn</h3>
            <p>
              Mỗi người khởi đầu với 7 lá ngẫu nhiên và 1 lá <strong>Gỡ Bom</strong>. Trong xấp bài rút luôn ẩn chứa số lá <strong>Mèo Nổ</strong> ít hơn số người chơi đúng 1 lá. Đến lượt, bạn có thể đánh bao nhiêu lá hành động tùy thích, rồi <strong>rút 1 lá để kết thúc lượt</strong> (trừ khi dùng Bỏ Lượt hoặc Tấn Công). Ai sống sót cuối cùng sẽ thắng!
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-bold text-amber-300">Combo ghép bài</h3>
            <ul className="space-y-1.5 list-disc pl-5">
              <li>
                <strong>Bộ 2 lá giống nhau</strong> (thường dùng Mèo Taco, Dưa Hấu, Khoai Tây, Cầu Vồng, Râu Dê): Chọn 1 đối thủ và rút trộm ngẫu nhiên 1 lá trên tay họ.
              </li>
              <li>
                <strong>Bộ 3 lá giống nhau</strong>: Chọn 1 đối thủ và gọi tên chính xác 1 loại bài bạn muốn lấy; nếu họ có, bạn nhận ngay lá đó.
              </li>
              <li>
                <strong>Bộ 5 lá khác loại hoàn toàn</strong>: Nhặt lại 1 lá bất kỳ từ chồng bài bỏ (trừ Mèo Nổ).
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h3 className="text-base font-bold text-amber-300">Các lá chức năng</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {RULE_ORDER.map((t) => {
                const meta = CARD_CATALOG[t];
                return (
                  <div
                    key={t}
                    className="p-3 rounded-xl bg-[#081C16] border border-emerald-800/60"
                  >
                    <div className="font-bold text-sm" style={{ color: meta.accentHex === '#B91C1C' ? '#F87171' : meta.accentHex === '#DC2626' ? '#F87171' : '#FDE68A' }}>
                      {meta.name}
                    </div>
                    <p className="mt-1 text-xs text-emerald-100/80">{meta.shortDesc}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
