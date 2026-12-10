/**
 * توليد تأخير زمني عشوائي (بالملي ثانية) لتجنب الحظر
 */
const getRandomDelay = (min = 8000, max = 22000) => {
    return Math.floor(Math.random() * (max - min + 1) + min);
};

/**
 * إيقاف التنفيذ مؤقتاً
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * إضافة طابع زمني وهاش عشوائي لجعل الرسالة فريدة رياضياً لتجنب فلتر السبام
 */
const addSpintax = (text) => {
    const time = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    const hash = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${text}\n\n[م: ${hash} | ${time}]`;
};

module.exports = { getRandomDelay, sleep, addSpintax };
