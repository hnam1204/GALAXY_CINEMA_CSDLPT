import { SectionHeading } from '@/shared/ui/SectionHeading';
import type { Cinema } from '../model/showtime.types';

interface CinemaMapSectionProps {
  cinema: Cinema;
}

export function CinemaMapSection({ cinema }: CinemaMapSectionProps) {
  const query = encodeURIComponent(`${cinema.name} ${cinema.address}`);
  const mapUrl = `https://maps.google.com/maps?q=${query}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  return (
    <section className="space-y-4">
      <SectionHeading title="ĐỊA CHỈ VÀ THÔNG TIN RẠP" />
      <iframe
        title={`Bản đồ ${cinema.name}`}
        src={mapUrl}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="h-[260px] w-full rounded-lg border border-gray-200 md:h-[300px]"
      />
      <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50/70 p-4 text-sm leading-relaxed text-[#4A4A4A]">
        <p className="font-bold text-[#333333]">{cinema.name}</p>
        <p>
          Tọa lạc tại <strong>{cinema.address}</strong>, cụm rạp trang bị hệ thống màn chiếu sắc nét,
          âm thanh vòm sống động chuẩn Hollywood cùng không gian sảnh chờ hiện đại, khu vực bắp nước
          tiện lợi và bãi đỗ xe rộng rãi phục vụ khán giả mọi khung giờ.
        </p>
      </div>
    </section>
  );
}
