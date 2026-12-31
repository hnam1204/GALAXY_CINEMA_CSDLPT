import { Minus, Plus, Popcorn } from 'lucide-react';
import { useFeedbackStore } from '@/shared/feedback';
import { formatCurrency } from '@/shared/lib/format';
import { useBookingStore } from '../model/bookingStore';
import { useCombos } from '../model/useCombos';

export function Step3Combos() {
  const { combos, setComboQty } = useBookingStore();
  const { data: comboCatalog = [] } = useCombos();

  const handleIncrease = (comboId: string, qty: number) => {
    if (qty >= 10) {
      useFeedbackStore.getState().pushToast({ tone: 'info', message: 'Mỗi loại combo chỉ được đặt tối đa 10 phần.' });
      return;
    }
    setComboQty(comboId, qty + 1);
  };

  return (
    <div className="rounded-md bg-white p-5 shadow-xs border border-neutral-100 space-y-4">
      <h3 className="text-base font-bold text-[#333333]">Chọn bắp nước &amp; Combo</h3>
      <div className="divide-y divide-neutral-100">
        {comboCatalog.map((item) => {
          const qty = combos[item.id] || 0;
          return (
            <div key={item.id} className="flex items-center justify-between gap-4 py-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[#f58020]">
                  <Popcorn className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#333333]">{item.name}</p>
                  <p className="text-xs text-neutral-500">{item.description}</p>
                  <p className="mt-1 text-xs font-bold text-[#034ea2]">
                    {formatCurrency(item.price)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setComboQty(item.id, qty - 1)}
                  className="flex h-7 w-7 items-center justify-center rounded border border-neutral-300 hover:bg-neutral-100"
                  aria-label="Giảm"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => handleIncrease(item.id, qty)}
                  className="flex h-7 w-7 items-center justify-center rounded border border-neutral-300 hover:bg-neutral-100"
                  aria-label="Tăng"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
