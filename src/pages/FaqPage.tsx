import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  FAQ_CATEGORIES,
  FAQ_ITEMS,
  POLICY_SECTIONS,
  type FaqCategoryId,
} from '@/features/editorial-home';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { useDocumentMeta } from '@/shared/lib/useDocumentMeta';

export default function FaqPage() {
  useDocumentMeta(
    'Hỏi Đáp & Chính Sách | CINEMAVERSE',
    'Giải đáp câu hỏi thường gặp về đặt vé Chuyển Khoản Ngân Hàng, thành viên G-Star, tích đổi điểm Stars, vé U22 và quy chế hoạt động CINEMAVERSE.',
  );
  const [category, setCategory] = useState<FaqCategoryId>('all');
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0].id);

  const visibleItems =
    category === 'all' ? FAQ_ITEMS : FAQ_ITEMS.filter((item) => item.category === category);

  return (
    <div className="mx-auto max-w-screen-xl space-y-12 px-4 py-10">
      <div className="space-y-4">
        <SectionHeading title="CÂU HỎI THƯỜNG GẶP (FAQ)" as="h1" />
        <p className="text-sm text-[#777777]">
          Tổng hợp quy định đặt vé trực tuyến, thành viên Star / G-Star / X-Star và chính sách sử
          dụng tại Galaxy Cinema.
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {FAQ_CATEGORIES.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`rounded px-4 py-2 text-xs font-bold transition ${
                category === tab.id
                  ? 'bg-[#034EA2] text-white'
                  : 'border border-neutral-300 bg-white text-[#4A4A4A] hover:border-[#034EA2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
          {visibleItems.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? '' : item.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#333333] hover:text-[#F58020]"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-neutral-500 transition-transform ${
                      isOpen ? 'rotate-180 text-[#F58020]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-neutral-100 bg-[#F9F9F9] px-5 py-4 text-sm leading-relaxed text-[#4A4A4A]">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <section className="space-y-5">
        <SectionHeading title="QUY CHẾ & CHÍNH SÁCH HOẠT ĐỘNG" />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {POLICY_SECTIONS.map((section) => (
            <article
              key={section.id}
              id={section.id}
              className="scroll-mt-24 space-y-2 rounded-lg border border-neutral-200 bg-white p-5"
            >
              <h3 className="text-base font-bold text-[#034EA2]">{section.title}</h3>
              <p className="text-sm leading-relaxed text-[#4A4A4A]">{section.content}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
