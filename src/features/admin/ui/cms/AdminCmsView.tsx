import { useState } from 'react';
import { AdminPageHeader } from '../kit';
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
      <AdminPageHeader
        title="Quản Trị Nội Dung CMS"
        description="Quản lý Banner Hero trang chủ, bài khuyến mãi và góc điện ảnh."
      />
      <div className="adm-subtle inline-flex flex-wrap rounded-xl border p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
              tab === t.id ? 'bg-[#034EA2] text-white shadow-xs' : 'adm-muted hover:text-[#034EA2]'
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
