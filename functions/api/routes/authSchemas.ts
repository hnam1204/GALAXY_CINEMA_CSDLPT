import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Họ và tên phải có ít nhất 2 ký tự').max(80),
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
  phone: z.string().trim().min(8, 'Số điện thoại không hợp lệ').max(20),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(128),
});

export const forgotSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
});
