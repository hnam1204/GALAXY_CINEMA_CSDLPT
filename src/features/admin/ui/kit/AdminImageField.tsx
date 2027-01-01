import { useId } from 'react';
import { SafeImage } from '@/shared/ui/SafeImage';
import { AdminField } from './AdminField';
import { ADM_INPUT_CLS } from './adminInputStyles';

interface AdminImageFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  variant: 'poster' | 'banner' | 'square';
  placeholder?: string;
  required?: boolean;
  hint?: string;
}

const PREVIEW_CLASS = {
  poster: 'aspect-[2/3] w-14',
  banner: 'aspect-video w-28',
  square: 'aspect-square w-16',
};

export function AdminImageField({
  label, value, onChange, variant, placeholder = 'https://... hoặc /images/...', required, hint,
}: AdminImageFieldProps) {
  const id = useId();
  const trimmed = value.trim();
  const fallbackKind = variant === 'banner' ? 'banner' : 'poster';

  return (
    <AdminField label={label} htmlFor={id} required={required} hint={hint}>
      <div className="flex items-start gap-3">
        <div className={`adm-subtle shrink-0 overflow-hidden rounded-lg border ${PREVIEW_CLASS[variant]}`}>
          {trimmed ? (
            <SafeImage src={trimmed} alt={label} kind={fallbackKind} className="h-full w-full object-cover" />
          ) : (
            <div className="adm-muted flex h-full w-full items-center justify-center p-1 text-center text-[10px]">
              Chưa có ảnh
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <input
            id={id}
            type="text"
            required={required}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={ADM_INPUT_CLS}
          />
          {!trimmed && (
            <p className="text-[11px] font-medium text-amber-600">Nhập URL ảnh https:// hoặc đường dẫn nội bộ / để xem trước.</p>
          )}
        </div>
      </div>
    </AdminField>
  );
}
