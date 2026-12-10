import { Request, Response, NextFunction } from 'express';

// 🔒 SECURITY CONTROLS: Strict teacher ID validation.
export function isValidTeacherId(teacherId: unknown): teacherId is string {
  if (typeof teacherId !== 'string') return false;
  return /^[a-zA-Z0-9_\-]{1,50}$/.test(teacherId);
}

// 🔒 SECURITY CONTROLS: Identifying Admin account elements
export function isAdminTeacher(teacherId: string): boolean {
  return teacherId === 'admin' || teacherId === 'admin_instance';
}

// 🔒 SECURITY CONTROLS: String Sanitizer.
export function sanitizeString(str: unknown, maxLength: number): string {
  if (typeof str !== 'string') return '';
  let cleaned = str.trim().slice(0, maxLength);
  cleaned = cleaned.replace(/<[^>]*>/g, '');
  return cleaned;
}

// 🔒 SECURITY CONTROLS: Safe Spintax Parser
export function parseSpintax(text: string): string {
  if (typeof text !== 'string') return '';
  let processed = text;
  while (processed.includes('{') && processed.includes('}')) {
    const nextProcessed = processed.replace(/\{([^{}]+)\}/g, (match, choices) => {
      if (!choices.includes('|')) return match;
      const list = choices.split('|');
      const randomIndex = Math.floor(Math.random() * list.length);
      return list[randomIndex].trim();
    });
    if (nextProcessed === processed) break;
    processed = nextProcessed;
  }
  return processed;
}

// 🔒 SECURITY CONTROLS: Phone Number Validator.
export function validatePhone(phone: unknown): string | null {
  if (typeof phone !== 'string') return null;
  let trimmed = phone.trim();
  
  // Auto-format local Saudi numbers to international format
  if (trimmed.startsWith('05') && trimmed.length === 10) {
    trimmed = '966' + trimmed.substring(1);
  } else if (trimmed.startsWith('00')) {
    trimmed = trimmed.substring(2);
  } else if (trimmed.startsWith('+')) {
    trimmed = trimmed.substring(1);
  }

  const validPhoneRegex = /^[0-9]{7,20}(@c\.us|@g\.us)?$/;
  if (!validPhoneRegex.test(trimmed)) {
    return null;
  }
  return trimmed;
}
