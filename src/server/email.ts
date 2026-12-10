import nodemailer from 'nodemailer';

let mailTransporter: any = null;

export function getMailTransporter() {
  if (mailTransporter === null) {
    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = parseInt(process.env.SMTP_PORT || '587');
    const user = process.env.SMTP_USER || '';
    const pass = process.env.SMTP_PASS || '';

    if (user && pass) {
      mailTransporter = nodemailer.createTransport({
        pool: true,
        maxConnections: 5,
        maxMessages: 100,
        host: host,
        port: port,
        secure: port === 465,
        connectionTimeout: 10000, 
        greetingTimeout: 10000,
        socketTimeout: 15000,
        tls: { rejectUnauthorized: false },
        // @ts-ignore
        family: 4,
        auth: {
          user: user,
          pass: pass
        }
      } as any);
      console.log('[Email Dispatcher] Enabled real SMTP transporter with Connection Pooling.');
    } else {
      mailTransporter = 'mock'; 
      console.log('[Email Dispatcher] Mock fallback active.');
    }
  }
  return mailTransporter;
}

export async function sendOtpEmail(email: string, username: string, otpCode: string) {
  const transporter = getMailTransporter();
  
  const htmlContent = `
  <!DOCTYPE html>
  <html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>رمز التحقق الآمن - مجمع البراء بن مالك</title>
    <style>
      body {
        margin: 0;
        padding: 0;
        width: 100% !important;
        background-color: #FBF9F6;
        font-family: 'Cairo', 'Tajawal', 'Segoe UI', Tahoma, Arial, sans-serif;
        text-align: right;
        direction: rtl;
        color: #304B68;
      }
      .wrapper {
        background-color: #FBF9F6;
        padding: 40px 10px;
        text-align: center;
      }
      .container {
        max-width: 580px;
        margin: 0 auto;
        background-color: #ffffff;
        border-radius: 24px;
        overflow: hidden;
        border: 2px solid #D9952C;
        direction: rtl;
        text-align: right;
        box-shadow: 0 15px 30px rgba(48, 75, 104, 0.08);
      }
      .inner-border {
        border: 1px solid #397767;
        margin: 6px;
        border-radius: 18px;
        overflow: hidden;
      }
      .header {
        background-color: #304B68;
        padding: 40px 24px;
        text-align: center;
        color: #ffffff;
        border-bottom: 4px solid #D9952C;
      }
      .header h1 {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
        color: #FFFFFF;
        text-shadow: 0 2px 4px rgba(0,0,0,0.15);
      }
      .header p {
        margin: 8px 0 0 0;
        font-size: 13px;
        color: #FBF9F6;
        opacity: 0.95;
        font-weight: bold;
      }
      .content {
        padding: 40px 32px;
        line-height: 1.8;
      }
      .ornament {
        text-align: center;
        color: #D9952C;
        font-size: 24px;
        margin: 10px 0;
      }
      .greeting {
        font-size: 18px;
        font-weight: 800;
        margin-bottom: 18px;
        color: #397767;
        border-bottom: 2px solid #FBF9F6;
        padding-bottom: 12px;
      }
      .intro-text {
        font-size: 15px;
        color: #304B68;
        margin-bottom: 24px;
      }
      .divider {
        text-align: center;
        margin: 28px 0;
        color: #D9952C;
        font-size: 18px;
        font-weight: bold;
      }
      .otp-card {
        background-color: #FBF9F6;
        border: 2px dashed #D9952C;
        border-radius: 20px;
        padding: 30px 24px;
        text-align: center;
        margin: 30px 0;
      }
      .otp-code {
        font-family: monospace;
        font-size: 44px;
        font-weight: 900;
        letter-spacing: 8px;
        color: #304B68;
        margin: 0;
        text-shadow: 1px 1px 2px rgba(48, 75, 104, 0.1);
        text-align: center;
        direction: ltr;
        display: inline-block;
      }
      .otp-hint {
        font-size: 12px;
        color: #AE8E6F;
        margin-top: 15px;
        font-weight: 700;
      }
      .security-warning {
        background-color: #FDF2F2;
        border-right: 5px solid #EF4444;
        padding: 18px 22px;
        border-radius: 14px;
        margin-top: 32px;
        font-size: 13px;
        color: #9B2C2C;
        font-weight: 600;
        line-height: 1.7;
      }
      .footer {
        background-color: #304B68;
        padding: 30px;
        border-top: 4px solid #D9952C;
        font-size: 12px;
        color: #FBF9F6;
        text-align: center;
        line-height: 1.6;
      }
      .footer-logo {
        font-weight: bold;
        color: #D9952C;
        margin-bottom: 6px;
        font-size: 14px;
      }
      .footer p {
        margin: 4px 0;
        opacity: 0.85;
      }
    </style>
  </head>
  <body>
    <div class="wrapper">
      <div class="container">
        <div class="inner-border">
          <div class="header">
            <div class="ornament">۞</div>
            <h1>مجمع البراء بن مالك التعليمي القرآني</h1>
            <p>نظام التحقق السيبراني والوصول الآمن 🔐</p>
          </div>
          <div class="content">
            <div class="greeting">أهلاً بك، الأستاذ الكريم: ${username} 🌟</div>
            <div class="intro-text">
              تم استقبال طلب لتسجيل الدخول أو إجراء هام يتطلب المصادقة الثنائية في حسابك بصرح مجمع حلقات البراء بن مالك. لاستكمال عملية الولوج وتأمين الهوية الرقمية، يرجى استخدام رمز التحقق لمرة واحدة (OTP) الممثل أدناه:
            </div>
            
            <div class="otp-card">
              <p class="otp-code">${otpCode}</p>
              <div class="otp-hint">هذا الرمز صالح للاستخدام لمرة واحدة فقط وينتهي بعد 5 دقائق. نرجو عدم مشاركته تماماً مع أي زميل حفاظاً على سلامة بيانات المجمع.</div>
            </div>

            <div class="divider">۞ ──────── ✤ ──────── ۞</div>

            <div class="security-warning">
              ⚠️ <strong>تنبيه فني سيبراني هام:</strong> إذا لم تكن أنت من طلب هذا الرمز، فيرجى تجاهل هذا البريد تماماً ونوصي بتغيير كلمة مرور حسابك فوراً منعاً لأي محاولة تطفل غير مصرح بها.
            </div>
          </div>
          <div class="footer">
            <div class="footer-logo">صرح مجمع البراء بن مالك القرآني العامر</div>
            <p>تحت إشراف الجمعية الخيرية لتحفيظ القرآن الكريم بالرياض</p>
            <p>© 1447هـ - كافة الحقوق التقنية والتعليمية محفوظة للمجمع</p>
          </div>
        </div>
      </div>
    </div>
  </body>
  </html>
  `;

  if (transporter !== 'mock') {
    try {
      await transporter.sendMail({
        from: `"${process.env.SMTP_FROM_NAME || 'بوابة الحلقات التعليمية'}" <${process.env.SMTP_FROM_EMAIL || transporter.options?.auth?.user}>`,
        to: email,
        subject: `🔑 رمز التحقق لمرة واحدة هو [ ${otpCode} ]`,
        html: htmlContent
      });
      console.log(`[Email Dispatcher] Beautiful OTP email sent successfully to ${email}`);
    } catch (err) {
      console.error(`[Email Dispatcher] Failed to send real SMTP email to ${email}:`, err);
    }
  } else {
    console.log(`\n======================================================`);
    console.log(`✉️  [MOCK SMTP SIMULATION - GORGEOUS HTML EMAIL CAPTURED]`);
    console.log(`To: ${email}`);
    console.log(`Subject: 🔑 رمز التحقق لمرة واحدة هو [ ${otpCode} ]`);
    console.log(`------------------------------------------------------`);
    console.log(`[HTML Excerpt]`);
    console.log(`👉👉👉  OTP CODE: ${otpCode}  👈👈👈`);
    console.log(`======================================================\n`);
  }
}

export async function sendWelcomeEmail(email: string, fullName: string, username: string, passWordPlain: string, role: string) {
  const transporter = getMailTransporter();
  const formattedRole = role === 'admin' || role === 'supervisor' ? 'مشرف نظام' : 'معلم حلقة';
  
  const siteUrl = process.env.APP_URL || 'https://ais-dev-3ppeowdbdlmzjwlo4fvtyw-425412527558.europe-west1.run.app';

  const htmlContent = `
  <!DOCTYPE html>
  <html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>تفعيل حسابك في مجمع البراء بن مالك</title>
    <style>
      body {
        margin: 0;
        padding: 0;
        width: 100% !important;
        background-color: #FBF9F6;
        font-family: 'Cairo', 'Tajawal', 'Segoe UI', Tahoma, Arial, sans-serif;
        text-align: right;
        direction: rtl;
        color: #304B68;
      }
      .wrapper {
        background-color: #FBF9F6;
        padding: 40px 10px;
        text-align: center;
      }
      .container {
        max-width: 580px;
        margin: 0 auto;
        background-color: #ffffff;
        border-radius: 24px;
        overflow: hidden;
        border: 2px solid #D9952C;
        direction: rtl;
        text-align: right;
        box-shadow: 0 15px 30px rgba(48, 75, 104, 0.08);
      }
      .inner-border {
        border: 1px solid #397767;
        margin: 6px;
        border-radius: 18px;
        overflow: hidden;
      }
      .header {
        background-color: #304B68;
        padding: 40px 24px;
        text-align: center;
        color: #ffffff;
        border-bottom: 4px solid #D9952C;
      }
      .header h1 {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
        color: #FFFFFF;
        text-shadow: 0 2px 4px rgba(0,0,0,0.15);
      }
      .header p {
        margin: 8px 0 0 0;
        font-size: 13px;
        color: #FBF9F6;
        opacity: 0.95;
        font-weight: bold;
      }
      .content {
        padding: 40px 32px;
        line-height: 1.8;
      }
      .ornament {
        text-align: center;
        color: #D9952C;
        font-size: 24px;
        margin: 10px 0;
      }
      .greeting {
        font-size: 18px;
        font-weight: 800;
        margin-bottom: 18px;
        color: #397767;
        border-bottom: 2px solid #FBF9F6;
        padding-bottom: 12px;
      }
      .intro-text {
        font-size: 15px;
        color: #304B68;
        margin-bottom: 24px;
      }
      .credentials-card {
        background-color: #FBF9F6;
        border: 1px solid #eef2f6;
        border-right: 4px solid #D9952C;
        border-radius: 16px;
        padding: 24px;
        margin: 30px 0;
        text-align: right;
      }
      .credentials-title {
        font-size: 14px;
        font-weight: 700;
        color: #397767;
        margin-bottom: 15px;
        border-bottom: 1px solid #e2e8f0;
        padding-bottom: 10px;
      }
      .credential-row {
        display: flex;
        justify-content: space-between;
        padding: 12px 0;
        border-bottom: 1px dashed #e2e8f0;
        font-size: 14px;
      }
      .credential-row:last-child {
        border-bottom: none;
      }
      .credential-label {
        color: #304B68;
        font-weight: 600;
      }
      .credential-value {
        color: #304B68;
        font-weight: 700;
        font-family: monospace;
      }
      .credential-value.password {
        color: #ef4444;
        font-weight: 900;
        font-size: 16px;
      }
      .action-button {
        display: block;
        width: 200px;
        margin: 30px auto;
        background-color: #304B68;
        color: #ffffff;
        text-align: center;
        padding: 16px;
        border-radius: 12px;
        text-decoration: none;
        font-weight: bold;
        border-bottom: 4px solid #D9952C;
      }
      .footer {
        background-color: #304B68;
        padding: 30px;
        border-top: 4px solid #D9952C;
        font-size: 12px;
        color: #FBF9F6;
        text-align: center;
        line-height: 1.6;
      }
      .footer-logo {
        font-weight: bold;
        color: #D9952C;
        margin-bottom: 6px;
        font-size: 14px;
      }
      .footer p {
        margin: 4px 0;
        opacity: 0.85;
      }
    </style>
  </head>
  <body>
    <div class="wrapper">
      <div class="container">
        <div class="inner-border">
          <div class="header">
            <div class="ornament">۞</div>
            <h1>مجمع البراء بن مالك التعليمي القرآني</h1>
            <p>تفعيل الحساب والوصول للوحة التحكم 🚀</p>
          </div>
          <div class="content">
            <div class="greeting">أهلاً بك، ${fullName} 🌟</div>
            <div class="intro-text">
              يسرنا انضمامك إلى صرح مجمع حلقات البراء بن مالك القرآني. لقد تم إنشاء حسابك بنجاح بصلاحيات: <strong>${formattedRole}</strong>.
            </div>
            
            <div class="credentials-card">
              <div class="credentials-title">بيانات الدخول الأولية:</div>
              <div class="credential-row">
                <span class="credential-label">اسم المستخدم:</span>
                <span class="credential-value">${username}</span>
              </div>
              <div class="credential-row">
                <span class="credential-label">كلمة المرور:</span>
                <span class="credential-value password">${passWordPlain}</span>
              </div>
            </div>

            <a href="${siteUrl}" class="action-button">تسجيل الدخول الآن</a>
          </div>
          <div class="footer">
            <div class="footer-logo">صرح مجمع البراء بن مالك القرآني العامر</div>
            <p>تحت إشراف الجمعية الخيرية لتحفيظ القرآن الكريم بالرياض</p>
            <p>© 1447هـ - كافة الحقوق التقنية والتعليمية محفوظة للمجمع</p>
          </div>
        </div>
      </div>
    </div>
  </body>
  </html>
  `;

  if (transporter !== 'mock') {
    try {
      await transporter.sendMail({
        from: `"${process.env.SMTP_FROM_NAME || 'بوابة الحلقات التعليمية'}" <${process.env.SMTP_FROM_EMAIL || transporter.options?.auth?.user}>`,
        to: email,
        subject: `🚀 تفعيل حسابك في مجمع البراء بن مالك`,
        html: htmlContent
      });
      console.log(`[Email Dispatcher] Welcome email sent successfully to ${email}`);
    } catch (err) {
      console.error(`[Email Dispatcher] Failed to send welcome email to ${email}:`, err);
    }
  } else {
    console.log(`\n======================================================`);
    console.log(`✉️  [MOCK SMTP SIMULATION - WELCOME EMAIL]`);
    console.log(`To: ${email}`);
    console.log(`Subject: 🚀 تفعيل حسابك في مجمع البراء بن مالك`);
    console.log(`------------------------------------------------------`);
    console.log(`[HTML Excerpt]`);
    console.log(`👉👉👉  USERNAME: ${username} | PASSWORD: ${passWordPlain}  👈👈👈`);
    console.log(`======================================================\n`);
  }
}

export async function sendPasswordChangedEmail(email: string, username: string) {
  const transporter = getMailTransporter();

  const htmlContent = `
  <!DOCTYPE html>
  <html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>تنبيه أمني - مجمع البراء بن مالك</title>
    <style>
      body { width: 100% !important; background-color: #FBF9F6; font-family: 'Cairo', 'Tajawal', Tahoma, Arial, sans-serif; text-align: right; direction: rtl; color: #304B68; }
      .wrapper { background-color: #FBF9F6; padding: 40px 10px; text-align: center; }
      .container { max-width: 580px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; overflow: hidden; border: 2px solid #D9952C; text-align: right; box-shadow: 0 15px 30px rgba(48, 75, 104, 0.08); }
      .header { background-color: #304B68; padding: 20px; text-align: center; color: #ffffff; }
      .content { padding: 30px; }
      h2 { color: #304B68; font-size: 22px; margin-top: 0; }
      p { font-size: 16px; line-height: 1.6; color: #4A5568; }
      .footer { background-color: #F5EBE2; padding: 20px; text-align: center; font-size: 12px; color: #AE8E6F; }
    </style>
  </head>
  <body>
    <div class="wrapper">
      <div class="container">
        <div class="header">
          <h1>تنبيه أمني</h1>
        </div>
        <div class="content">
          <h2>مرحباً ${username}،</h2>
          <p>نود إعلامك بأنه تم تغيير كلمة المرور لحسابك في نظام إدارة المجمع بنجاح.</p>
          <p>إذا لم تكن أنت من قام بهذا الإجراء، يرجى التواصل مع الدعم الفني فوراً وتأمين حسابك.</p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} مجمع البراء بن مالك القرآني</p>
        </div>
      </div>
    </div>
  </body>
  </html>
  `;

  if (transporter !== 'mock') {
    await transporter.sendMail({
      from: '"مجمع البراء بن مالك" <no-reply@albaraa.org>',
      to: email,
      subject: 'تنبيه أمني: تم تغيير كلمة المرور',
      html: htmlContent
    });
  } else {
    console.log(`[Email Dispatcher] Mock password changed notification for ${username} (${email})`);
  }
}

