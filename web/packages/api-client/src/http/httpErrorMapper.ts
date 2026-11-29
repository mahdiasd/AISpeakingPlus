import type { AppError, NetworkErrorKind } from '@aispeaking/domain/models/error';
import { createAppError } from '@aispeaking/domain/models/error';

const STATUS_KIND_MAP: Record<number, { kind: NetworkErrorKind; fallback: string }> = {
  400: { kind: 'BAD_REQUEST', fallback: 'درخواست نامعتبر است.' },
  401: { kind: 'UNAUTHORIZED', fallback: 'نشست کاربری منقضی شده است.' },
  402: { kind: 'PAYMENT_REQUIRED', fallback: 'برای ادامه نیاز به اشتراک دارید.' },
  403: { kind: 'FORBIDDEN', fallback: 'دسترسی به این بخش مجاز نیست.' },
  404: { kind: 'NOT_FOUND', fallback: 'مورد درخواستی یافت نشد.' },
  409: { kind: 'CONFLICT', fallback: 'تداخل در ثبت اطلاعات رخ داد.' },
  410: { kind: 'GONE', fallback: 'این منبع دیگر در دسترس نیست.' },
  415: { kind: 'UNSUPPORTED_MEDIA_TYPE', fallback: 'فرمت ارسالی پشتیبانی نمی‌شود.' },
  429: { kind: 'TOO_MANY_REQUESTS', fallback: 'تعداد درخواست‌ها بیش از حد مجاز است.' },
  503: { kind: 'SERVICE_UNAVAILABLE', fallback: 'سرویس موقتاً در دسترس نیست.' },
};

export function mapHttpStatusToAppError(statusCode: number, message?: string | null): AppError {
  const trimmed = message?.trim() ?? '';
  const mapped = STATUS_KIND_MAP[statusCode];
  if (mapped) {
    return createAppError(
      mapped.kind,
      trimmed.length > 0 ? trimmed : mapped.fallback,
      statusCode,
    );
  }
  if (statusCode >= 500) {
    return createAppError(
      'INTERNAL_SERVER',
      trimmed.length > 0 ? trimmed : 'خطای داخلی سرور رخ داد.',
      statusCode,
    );
  }
  return createAppError(
    'UNKNOWN',
    trimmed.length > 0 ? trimmed : 'خطایی در ارتباط با سرور رخ داد.',
    statusCode,
  );
}
