import { z } from 'zod';
import { normalizeDisplayName } from '../lib/nameNormalizer';
import { getVnNowDate } from '../lib/time';

function normalizePhone(value: string): string {
  return value.replace(/\s+/g, '').trim();
}

function isValidBirthDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const todayVn = getVnNowDate();
  const currentYear = Number(todayVn.slice(0, 4));
  if (year < 1920 || year > currentYear || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  const realDate =
    check.getUTCFullYear() === year &&
    check.getUTCMonth() + 1 === month &&
    check.getUTCDate() === day;
  return realDate && value <= todayVn;
}

export const nameSchema = z
  .string()
  .transform(normalizeDisplayName)
  .refine((val) => val.length >= 2 && val.length <= 80, 'Họ và tên phải có từ 2 đến 80 ký tự');

export const phoneSchema = z
  .string()
  .transform(normalizePhone)
  .refine((val) => /^0\d{9}$/.test(val), 'Số điện thoại phải gồm 10 chữ số bắt đầu bằng 0');

export const genderSchema = z.enum(['MALE', 'FEMALE'], {
  message: 'Vui lòng chọn giới tính',
});

export const birthDateSchema = z
  .string()
  .trim()
  .refine(isValidBirthDate, 'Ngày sinh không hợp lệ hoặc vượt quá ngày hiện tại');

export const registerSchema = z
  .object({
    name: nameSchema,
    email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
    phone: phoneSchema,
    gender: genderSchema,
    birthDate: birthDateSchema,
    password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự').max(128),
    confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu').max(128),
    acceptTerms: z.literal(true, {
      message: 'Vui lòng đồng ý Điều khoản dịch vụ và Chính sách bảo mật',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

export const updateProfileSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  gender: genderSchema.nullable().optional(),
  birthDate: birthDateSchema.nullable().optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại').max(128),
    newPassword: z.string().min(6, 'Mật khẩu mới phải có ít nhất 6 ký tự').max(128),
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu mới').max(128),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
    path: ['newPassword'],
  })
  .refine((data) => data.confirmPassword === data.newPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

export const redeemStarsSchema = z.object({
  stars: z.union([z.literal(20), z.literal(40), z.literal(60), z.literal(100)], {
    message: 'Chỉ hỗ trợ đổi các gói 20, 40, 60 hoặc 100 Stars',
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(128),
});

export const forgotSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
});
