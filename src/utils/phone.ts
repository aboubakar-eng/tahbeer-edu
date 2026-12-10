export const formatWhatsAppLink = (phone: string | undefined | null, message?: string) => {
  if (!phone) return '';
  let cleaned = phone.replace(/[^0-9]/g, '');
  
  if (cleaned.startsWith('05') && cleaned.length === 10) {
    cleaned = '966' + cleaned.substring(1);
  } else if (cleaned.startsWith('00')) {
    cleaned = cleaned.substring(2);
  }
  
  const baseUrl = `https://api.whatsapp.com/send?phone=${cleaned}`;
  if (message) {
    return `${baseUrl}&text=${encodeURIComponent(message)}`;
  }
  return baseUrl;
};
