/**
 * @module src/server/middlewares/rateLimiter
 * وسيط تحديد معدل الطلبات المتدرج (Smart Escalating Rate Limiter) مع استثناء الشبكة المحلية LAN.
 */

export interface RateLimitData {
  requests: number;
  resetTime: number;
  blockLevel: number;
  lastRequestTime: number;
}

const rateLimits = new Map<string, RateLimitData>();

/**
 * يتحقق مما إذا كان عنوان IP ينتمي إلى الشبكة المحلية الخاصة (LAN / Localhost) لضمان العمل دون حظر داخل المسجد.
 */
export function isPrivateOrLocalIp(ip: string): boolean {
  if (!ip) return true;
  const clean = ip.replace(/^::ffff:/, '').trim();
  return (
    clean === '127.0.0.1' ||
    clean === '::1' ||
    clean === 'localhost' ||
    clean.startsWith('10.') ||
    clean.startsWith('192.168.') ||
    clean.startsWith('169.254.') ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(clean)
  );
}

/**
 * ينشئ وسيط تحديد معدل الطلبات مع عقوبات تصاعدية لعناوين الإنترنت الخارجية واستثناء عناوين LAN المحلية.
 */
export function createRateLimiter(baseWindowMs: number, maxRequests: number, defaultErrorMessage: string) {
  return (req: any, res: any, next: any) => {
    const clientIp = (
      (req.headers['cf-connecting-ip'] as string) ||
      (req.headers['x-real-ip'] as string) ||
      (req.headers['x-forwarded-for'] as string) ||
      req.ip ||
      req.socket?.remoteAddress ||
      '127.0.0.1'
    )
      .split(',')[0]
      .trim();

    const cleanIp = clientIp.replace(/^::ffff:/, '').trim();
    if (isPrivateOrLocalIp(cleanIp)) {
      return next();
    }

    const key = `${req.path}:${clientIp}`;
    const now = Date.now();

    let record = rateLimits.get(key);

    if (!record) {
      record = { requests: 1, resetTime: now + baseWindowMs, blockLevel: 0, lastRequestTime: now };
      rateLimits.set(key, record);
      return next();
    }

    if (now - record.lastRequestTime > 2 * 3600000) {
      record.blockLevel = 0;
      record.requests = 0;
    }

    record.lastRequestTime = now;

    if (now > record.resetTime) {
      if (record.requests <= maxRequests) {
        record.blockLevel = 0;
      }
      record.requests = 1;
      record.resetTime = now + baseWindowMs;
      return next();
    }

    record.requests++;

    if (record.requests > maxRequests) {
      if (record.requests === maxRequests + 1) {
        record.blockLevel++;
        let penaltyMs = baseWindowMs;
        if (record.blockLevel === 2) penaltyMs = 10 * 60000;
        if (record.blockLevel >= 3) penaltyMs = 60 * 60000;

        record.resetTime = now + penaltyMs;
      }

      const retryAfterSeconds = Math.ceil((record.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfterSeconds.toString());

      let msg = defaultErrorMessage;
      if (record.blockLevel === 2) msg = 'تحذير أمني: رصدنا محاولات متكررة. لقد تم حظرك مؤقتاً لمدة 10 دقائق.';
      if (record.blockLevel >= 3) msg = 'تحذير أمني شديد: تجاوزت الحد الأقصى للمحاولات بشكل كبير. تم حظرك لمدة ساعة كاملة.';

      return res.status(429).json({
        error: msg,
        retryAfter: retryAfterSeconds,
        blockLevel: record.blockLevel
      });
    }

    next();
  };
}
