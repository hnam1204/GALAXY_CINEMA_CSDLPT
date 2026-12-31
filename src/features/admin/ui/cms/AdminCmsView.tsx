import { useState } from 'react';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { AdminCmsBannersTab } from './AdminCmsBannersTab';
import { AdminCmsPromotionsTab } from './AdminCmsPromotionsTab';
import { AdminCmsArticlesTab } from './AdminCmsArticlesTab';

export function AdminCmsView() {
  const [tab, setTab] = useState<'banners' | 'promotions' | 'articles'>('banners');
  const tabs: { id: 'banners' | 'promotions' | 'articles'; label: string }[] = [
    { id: 'banners', label: 'Banner Hero' },
    { id: 'promotions', label: 'Khuyến mãi' },
    { id: 'articles', label: 'Bình luận & Blog' },
  ];

  return (
    <div className="space-y-4">
      <SectionHeading title="QUẢN TRỊ NỘI DUNG CMS" as="h1" />
      <div className="flex flex-wrap gap-2 border-b border-neutral-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3.5 py-2 text-xs font-bold transition-colors ${
              tab === t.id ? 'bg-[#034EA2] text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'banners' && <AdminCmsBannersTab />}
      {tab === 'promotions' && <AdminCmsPromotionsTab />}
      {tab === 'articles' && <AdminCmsArticlesTab />}
    </div>
  );
}
