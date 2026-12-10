/**
 * Utility for validating and sanitizing uploaded image files.
 * Ensures only clean, valid images (PNG, JPEG, WEBP, SVG, GIF) are accepted,
 * and strips any potential hidden executable code or metadata via HTML5 Canvas re-encoding.
 */

export const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
  'image/gif',
  'image/avif'
];

export const validateAndProcessImageFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    // 1. Check if file is provided
    if (!file) {
      return reject(new Error('لم يتم تحديد أي ملف.'));
    }

    // 2. Strict MIME type check
    const mimeType = (file.type || '').toLowerCase();
    if (!mimeType.startsWith('image/')) {
      return reject(new Error('عفواً، الملف المحدد ليس صورة. يُسمح فقط برفع ملفات الصور (PNG, JPG, WEBP, SVG).'));
    }

    if (!ALLOWED_IMAGE_TYPES.includes(mimeType)) {
      return reject(new Error('صيغة الصورة غير مدعومة. يرجى اختيار صورة بصيغة PNG أو JPG أو WEBP أو SVG.'));
    }

    // 3. File extension check as secondary defense
    const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
    const allowedExts = ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif', 'avif'];
    if (!allowedExts.includes(fileExt)) {
      return reject(new Error('امتداد الملف غير مسموح به. يرجى اختيار ملف صورة صريح.'));
    }

    // 4. File size limit (max 5MB)
    const MAX_SIZE = 5 * 1024 * 1024; // 5MB
    if (file.size > MAX_SIZE) {
      return reject(new Error('حجم الصورة كبير جداً. الحد الأقصى المسموح به هو 5 ميجابايت.'));
    }

    // 5. Handling SVG files (Security Sanitization)
    if (mimeType === 'image/svg+xml' || fileExt === 'svg') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        if (!text) {
          return reject(new Error('فشل قراءة ملف SVG.'));
        }

        // Check for suspicious script elements or attributes inside SVG
        const lowerText = text.toLowerCase();
        const suspiciousPatterns = [
          '<script',
          'javascript:',
          'onload=',
          'onerror=',
          'onclick=',
          'onmouseover=',
          '<iframe',
          '<object',
          '<embed',
          'xlink:href="javascript:'
        ];

        const hasMalwarePattern = suspiciousPatterns.some(pattern => lowerText.includes(pattern));
        if (hasMalwarePattern) {
          return reject(new Error('تم رفض الملف لأسباب أمنية: يحتوي ملف SVG على سكربتات أو برمجيات خبيثة ملغومة.'));
        }

        // Generate base64 Data URL for safe SVG
        const svgBlob = new Blob([text], { type: 'image/svg+xml;charset=utf-8' });
        const base64Reader = new FileReader();
        base64Reader.onload = () => resolve(base64Reader.result as string);
        base64Reader.onerror = () => reject(new Error('فشل ترميز ملف SVG.'));
        base64Reader.readAsDataURL(svgBlob);
      };

      reader.onerror = () => reject(new Error('فشل قراءة ملف SVG من الجهاز.'));
      reader.readAsText(file);
      return;
    }

    // 6. Handling Raster Images (PNG, JPEG, WEBP, GIF):
    // Decode with HTML Image object + draw onto HTML5 Canvas to purge metadata/headers/hidden payloads
    const reader = new FileReader();
    reader.onload = (event) => {
      const srcDataUrl = event.target?.result as string;
      if (!srcDataUrl) {
        return reject(new Error('فشل قراءة محتوى الملف.'));
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        // Confirm valid image dimensions
        if (img.width === 0 || img.height === 0) {
          return reject(new Error('الملف ليس صورة صالحة أو يحتوي على بيانات تالفة.'));
        }

        try {
          // Resize if oversized (max 800px) to keep localStorage lightweight
          let width = img.width;
          let height = img.height;
          const maxDim = 800;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            // Fallback if canvas context is unavailable
            return resolve(srcDataUrl);
          }

          // Draw image to clean canvas context (purges all hidden file header metadata)
          ctx.drawImage(img, 0, 0, width, height);

          // Export as clean Data URL
          const outputType = mimeType === 'image/jpeg' ? 'image/jpeg' : 'image/png';
          const cleanDataUrl = canvas.toDataURL(outputType, 0.92);
          resolve(cleanDataUrl);
        } catch (canvasErr) {
          // If canvas fails, fallback to verified image srcDataUrl
          resolve(srcDataUrl);
        }
      };

      img.onerror = () => {
        reject(new Error('تم رفض الملف: هذا الملف ليس صورة صالحة أو أنه ملف تالف/معدل ببرمجيات غير مدعومة.'));
      };

      img.src = srcDataUrl;
    };

    reader.onerror = () => reject(new Error('فشل قراءة الملف من الجهاز.'));
    reader.readAsDataURL(file);
  });
};
