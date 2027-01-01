import { ADM_INPUT_CLS, AdminField } from '../kit';

export interface MovieMetaDraft {
  country: string;
  categoriesText: string;
  directorsText: string;
  actorsText: string;
  producersText: string;
  trailer: string;
  isFeatured: boolean;
  isImax: boolean;
}

interface Props {
  value: MovieMetaDraft;
  onChange: (patch: Partial<MovieMetaDraft>) => void;
}

export function AdminMovieMetaFields({ value, onChange }: Props) {
  return (
    <div className="space-y-3 border-t border-[var(--adm-border-subtle)] pt-3">
      <p className="adm-muted text-[11px] font-extrabold uppercase tracking-wider">Metadata điện ảnh &amp; Trailer</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <AdminField label="Quốc gia" htmlFor="mv-country">
          <input id="mv-country" value={value.country} onChange={(e) => onChange({ country: e.target.value })} placeholder="VD: Việt Nam, Mỹ" className={ADM_INPUT_CLS} />
        </AdminField>
        <AdminField label="Thể loại (phân cách bằng dấu phẩy)" htmlFor="mv-cats">
          <input id="mv-cats" value={value.categoriesText} onChange={(e) => onChange({ categoriesText: e.target.value })} placeholder="VD: Hành Động, Hài, Phiêu Lưu" className={ADM_INPUT_CLS} />
        </AdminField>
        <AdminField label="Đạo diễn" htmlFor="mv-dirs">
          <input id="mv-dirs" value={value.directorsText} onChange={(e) => onChange({ directorsText: e.target.value })} placeholder="VD: Lý Hải" className={ADM_INPUT_CLS} />
        </AdminField>
        <AdminField label="Diễn viên chính" htmlFor="mv-actors">
          <input id="mv-actors" value={value.actorsText} onChange={(e) => onChange({ actorsText: e.target.value })} placeholder="VD: Tiết Cương, Quách Ngọc Tuyên" className={ADM_INPUT_CLS} />
        </AdminField>
        <AdminField label="Nhà sản xuất" htmlFor="mv-prods">
          <input id="mv-prods" value={value.producersText} onChange={(e) => onChange({ producersText: e.target.value })} placeholder="VD: Galaxy Studio" className={ADM_INPUT_CLS} />
        </AdminField>
        <AdminField label="Trailer YouTube URL" htmlFor="mv-trailer">
          <input id="mv-trailer" type="url" value={value.trailer} onChange={(e) => onChange({ trailer: e.target.value })} placeholder="https://www.youtube.com/watch?v=..." className={ADM_INPUT_CLS} />
        </AdminField>
      </div>
      <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-bold">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={value.isFeatured} onChange={(e) => onChange({ isFeatured: e.target.checked })} className="accent-[#F58020]" />
          Phim nổi bật (★ Featured)
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={value.isImax} onChange={(e) => onChange({ isImax: e.target.checked })} className="accent-[#034EA2]" />
          Hỗ trợ định dạng IMAX
        </label>
      </div>
    </div>
  );
}
