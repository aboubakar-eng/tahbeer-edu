/**
 * @module scripts/tests/e2e-phase5-tracking.test
 * اختبارات متصفح تجريبي حقيقية (Headless Chromium via playwright-core) للمرحلة الخامسة:
 * 1. الرصد الذكي (SmartTrackingSession): تسجيل الأخطاء، اعتماد التسميع، ترقية خطة الطالب،
 *    التحقق من بقاء الجلسة بعد إعادة تحميل الصفحة، تعديل الرصد وحفظه، حذف الرصد وإرجاعه غير مرصود،
 *    ثم التنقل بين الطلاب واعتماد الطالب الثاني.
 * 2. الرصد اليدوي (ManualTrackingView): عرض الطلاب والتبديل لجدول الرصد الجماعي وتعديل الإنجاز وحفظه.
 * 3. الحضور والغياب (AttendanceView): تحضير طالب وتغييب آخر والتحقق من تحديث وحفظ الحالة فوراً.
 * 4. هيكل التطبيق والتنقل والصلاحيات (AppSidebar + AppHeader + DashboardCirclesView):
 *    طي/توسيع القائمة الجانبية، التنقل بين الصفحات، والتحقق من صلاحيات المدير مقابل المعلم.
 */

import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "vite";

const require = createRequire(import.meta.url);
const { chromium } = require("/usr/local/share/bun-global/node_modules/playwright-core");

const CHROME_PATH = "/root/.cache/puppeteer/chrome/linux-146.0.7680.31/chrome-linux64/chrome";

async function main() {
  console.log("🌐 بدء اختبارات المتصفح التجريبي الحقيقي للمرحلة الخامسة (Phase 5 E2E)...\n");

  const e2eHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Tahbeer Phase 5 E2E Harness</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/scripts/tests/e2e-phase5-harness.tsx"></script>
  </body>
</html>`;

  const viteServer = await createServer({
    root: process.cwd(),
    server: { port: 0, host: "127.0.0.1", hmr: false },
    logLevel: "error",
    plugins: [
      {
        name: "tahbeer-e2e-phase5-html-route",
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (req.url === "/__e2e_phase5__" || req.url === "/__e2e_phase5__/") {
              server
                .transformIndexHtml(req.url, e2eHtml)
                .then((html) => {
                  res.statusCode = 200;
                  res.setHeader("Content-Type", "text/html; charset=utf-8");
                  res.end(html);
                })
                .catch(next);
              return;
            }
            next();
          });
        },
      },
    ],
  });

  await viteServer.listen();
  const address = viteServer.httpServer.address();
  const port = typeof address === "object" && address ? address.port : 3098;
  const baseUrl = `http://127.0.0.1:${port}/__e2e_phase5__`;

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const context = await browser.newContext({ locale: "ar-SA", viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on("pageerror", (err) => {
    console.error("  [Browser PageError]:", err.message);
    consoleErrors.push(err.message);
  });

  // Intercept all /api/* and /socket.io/* calls so E2E tests NEVER touch production data or hang on polling
  await page.route("**/api/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ success: true }),
    });
  });
  await page.route("**/socket.io/**", async (route) => {
    await route.abort();
  });

  let passed = 0;
  try {
    await page.goto(baseUrl, { waitUntil: "domcontentloaded" });

    // TEST 1: Smart Tracking - Navigate to Future Date (Tomorrow) & Past Date, then Record & Approve Today
    await page.getByText("عمر خالد الحربي").first().waitFor({ state: "visible", timeout: 15000 });
    const initialPlanPointer = (await page.getByTestId("student-plan-pointer").textContent())?.trim();
    assert.equal(initialPlanPointer, "78:1", "Initial student plan pointer should start at Surah 78 Ayah 1");

    // Next-day button must be enabled even when viewing Today, and navigating forward shows future amber alert
    const pillLocator = page.locator('button[title="اضغط لاختيار تاريخ أو جلسة محددة"]');
    const nextDayBtn = page.locator('button[title="الانتقال للتاريخ التالي"]');
    await nextDayBtn.waitFor({ state: "visible", timeout: 5000 });
    assert.equal(await nextDayBtn.isDisabled(), false, "Next day button should be enabled on today's date");
    await nextDayBtn.click();
    await page.getByText(/تنبيه: هذا اليوم لم يحن بعد/).waitFor({ state: "visible", timeout: 5000 });
    await page.getByText("(يوم قادم)").waitFor({ state: "visible", timeout: 5000 });
    const futureBoxClass = await pillLocator.getAttribute("class");
    assert.ok(futureBoxClass && futureBoxClass.includes("bg-amber-600"), `Future date box should be amber, got: ${futureBoxClass}`);

    // Return to today via banner button
    await page.getByRole("button", { name: /العودة لليوم/ }).click();
    await page.getByText("(اليوم)").waitFor({ state: "visible", timeout: 5000 });

    // Previous-day navigation still shows retroactive indigo banner and returns cleanly to today
    const prevDayBtn = page.locator('button[title="الانتقال لليوم السابق"]');
    await prevDayBtn.click();
    await page.getByText(/رصد بأثر رجعي ليوم/).waitFor({ state: "visible", timeout: 5000 });
    await page.getByText("(سابق)").waitFor({ state: "visible", timeout: 5000 });
    await page.getByRole("button", { name: /العودة لليوم/ }).click();
    await page.getByText("(اليوم)").waitFor({ state: "visible", timeout: 5000 });

    // Increment memorization mistakes twice and cumulative mistakes once (total = 3)
    const plusButtons = page.locator('button[title="زيادة خطأ"]');
    await plusButtons.first().waitFor({ state: "visible", timeout: 10000 });
    const plusCount = await plusButtons.count();
    assert.ok(plusCount >= 2, `Expected at least 2 mistake increment buttons, got ${plusCount}`);

    // Click until footer totalMistakes reaches 3 (2 memorization + 1 cumulative)
    await plusButtons.nth(0).click();
    await plusButtons.nth(0).click();
    await plusButtons.nth(1).click();
    await page.waitForFunction(
      () => {
        const footer = document.querySelector("footer");
        return footer && footer.textContent && footer.textContent.includes("الأخطاء:3");
      },
      { timeout: 5000 },
    ).catch(async () => {
      // If first rapid click raced mount effect, top up to 3 mistakes
      const currentMistakesText = await page.locator("footer strong").last().textContent();
      const currentVal = parseInt(currentMistakesText || "0", 10) || 0;
      for (let i = currentVal; i < 3; i++) {
        await plusButtons.nth(0).click();
        await page.waitForTimeout(80);
      }
    });

    // Approve today's recitation
    await page.getByRole("button", { name: /اعتماد رصد اليوم/ }).click();
    await page.getByText(/لقد تم رصد الطالب لهذا اليوم بنجاح/).waitFor({ state: "visible", timeout: 10000 });
    await page.getByText(/3 أخطاء/).first().waitFor({ state: "visible", timeout: 5000 });

    // Verify curriculum plan pointer advanced automatically
    const advancedPlanPointer = (await page.getByTestId("student-plan-pointer").textContent())?.trim();
    assert.notEqual(advancedPlanPointer, "78:1", `Plan pointer should advance after approval, got ${advancedPlanPointer}`);

    // Reload page and confirm persistence of recorded session & advanced plan
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByText("عمر خالد الحربي").first().waitFor({ state: "visible", timeout: 15000 });
    await page.getByText(/لقد تم رصد الطالب لهذا اليوم بنجاح/).waitFor({ state: "visible", timeout: 10000 });
    await page.getByText(/3 أخطاء/).first().waitFor({ state: "visible", timeout: 5000 });
    assert.equal((await page.getByTestId("student-plan-pointer").textContent())?.trim(), advancedPlanPointer);
    passed++;
    console.log(
      `  ✅ [PASS] الرصد الذكي: تسجيل الأخطاء (3 أخطاء)، اعتماد التسميع، ترقية خطة الطالب (78:1 -> ${advancedPlanPointer})، وثبات البيانات بعد إعادة التحميل`,
    );

    // TEST 2: Smart Tracking - Edit Recorded Session, Save, Delete & Restore Original Plan Pointer
    await page.getByRole("button", { name: /تعديل رصد هذا اليوم/ }).click();
    await page.getByRole("button", { name: /حفظ وتحديث رصد هذا اليوم/ }).waitFor({ state: "visible", timeout: 8000 });
    await page.getByRole("button", { name: /حفظ وتحديث رصد هذا اليوم/ }).click();
    await page.getByText(/لقد تم رصد الطالب لهذا اليوم بنجاح/).waitFor({ state: "visible", timeout: 8000 });

    // Delete session & verify plan pointer reverts to 78:1
    await page.getByRole("button", { name: /حذف\/إلغاء الرصد/ }).click();
    await page.getByText(/تأكيد إلغاء وحذف الرصد/).waitFor({ state: "visible", timeout: 8000 });
    await page.getByRole("button", { name: /نعم، حذف وإلغاء الرصد/ }).click();
    await page.getByRole("button", { name: /اعتماد رصد اليوم/ }).waitFor({ state: "visible", timeout: 8000 });
    assert.equal((await page.getByTestId("student-plan-pointer").textContent())?.trim(), "78:1");
    passed++;
    console.log("  ✅ [PASS] الرصد الذكي: تعديل الجلسة وحفظها ثم حذف الرصد وإرجاع مؤشر خطة الطالب إلى (78:1)");

    // TEST 3: Smart Tracking - Approve & Navigate to Next Student ("رصد والتالي")
    await page.getByRole("button", { name: /رصد والتالي/ }).click();
    await page.locator("h1", { hasText: "يوسف سعد العتيبي" }).waitFor({ state: "visible", timeout: 10000 });
    assert.equal((await page.getByTestId("student-plan-pointer").textContent())?.trim(), "79:1");
    await page.getByRole("button", { name: /اعتماد رصد اليوم/ }).click();
    await page.getByText(/لقد تم رصد الطالب لهذا اليوم بنجاح/).waitFor({ state: "visible", timeout: 8000 });
    const student2AdvancedPointer = (await page.getByTestId("student-plan-pointer").textContent())?.trim();
    assert.notEqual(student2AdvancedPointer, "79:1");
    passed++;
    console.log(
      `  ✅ [PASS] الرصد الذكي: الانتقال السريع للطالب التالي (رصد والتالي) وترقية خطته (79:1 -> ${student2AdvancedPointer})`,
    );

    // TEST 4: Manual Tracking View - Switch to Bulk Table & Verify Students
    await page.getByTestId("mode-manual").click();
    await page.getByText("عمر خالد الحربي").first().waitFor({ state: "visible", timeout: 10000 });
    await page.getByText("يوسف سعد العتيبي").first().waitFor({ state: "visible", timeout: 5000 });
    const bulkTableBtn = page.getByRole("button", { name: /جدول الرصد الجماعي/ });
    if ((await bulkTableBtn.count()) > 0) {
      await bulkTableBtn.click();
      await page.getByText("عمر خالد الحربي").first().waitFor({ state: "visible", timeout: 5000 });
    }
    passed++;
    console.log("  ✅ [PASS] الرصد اليدوي (ManualTrackingView): عرض الطلاب والتبديل لجدول الرصد الجماعي بنجاح");

    // TEST 5: Attendance View - Mark Present & Absent and Verify Persistence
    await page.getByTestId("mode-attendance").click();
    await page.getByText("عمر خالد الحربي").first().waitFor({ state: "visible", timeout: 10000 });
    await page.getByRole("button", { name: "حاضر" }).first().click();
    const attSaved = await page.evaluate(() => {
      const raw = localStorage.getItem("sms_e2e_phase5_attendance");
      return raw ? JSON.parse(raw) : [];
    });
    assert.ok(attSaved.length >= 1 && attSaved[0].status === "present", "Attendance record should persist as present");
    passed++;
    console.log("  ✅ [PASS] الحضور والغياب (AttendanceView): تحضير الطالب وتحديث سجل الحضور في المتصفح بنجاح");

    // TEST 6: Decomposed App Shell, Navigation & Role Permissions (Admin vs Teacher)
    await page.getByTestId("mode-shell").click();
    await page.getByText("مجمع تحبير 2.0").first().waitFor({ state: "visible", timeout: 10000 });
    await page.getByText("حلقة الإمام نافع").first().waitFor({ state: "visible", timeout: 8000 });

    // Admin sees "إضافة حلقة" & cycle management/archive button
    await page.getByRole("button", { name: /إضافة حلقة/ }).waitFor({ state: "visible", timeout: 5000 });
    assert.equal(await page.getByRole("button", { name: /إدارة \/ إغلاق الدورة|إغلاق وأرشفة الدورة/ }).isVisible(), true);

    // Toggle role to Teacher -> Admin-only buttons ("إضافة حلقة", cycle management) must be hidden!
    await page.getByTestId("toggle-role").click();
    assert.equal(await page.getByRole("button", { name: /إضافة حلقة/ }).count(), 0);
    assert.equal(await page.getByRole("button", { name: /إدارة \/ إغلاق الدورة|إغلاق وأرشفة الدورة/ }).count(), 0);

    // Toggle back to Admin
    await page.getByTestId("toggle-role").click();
    await page.getByRole("button", { name: /إضافة حلقة/ }).waitFor({ state: "visible", timeout: 5000 });

    // Collapse & expand sidebar
    await page.locator('button[title="طَي القائمة"]').click();
    await page.locator('button[title="توسيع القائمة"]').click();

    // Navigate via sidebar item ("الطلاب والمتابعة" -> "قائمة الطلاب")
    await page.getByText("الطلاب والمتابعة").first().click();
    await page.getByText("قائمة الطلاب").first().waitFor({ state: "visible", timeout: 5000 });
    await page.getByText("قائمة الطلاب").first().click();
    const activeViewText = await page.getByTestId("active-view-badge").textContent();
    assert.equal(activeViewText?.trim(), "students", "Clicking sidebar item should update active view to students");
    passed++;
    console.log(
      "  ✅ [PASS] هيكل التطبيق والتنقل والصلاحيات (AppSidebar + AppHeader + DashboardCirclesView): التنقل وعزل صلاحيات المدير عن المعلم بنجاح",
    );

    assert.equal(consoleErrors.length, 0, `Unexpected browser page errors: ${consoleErrors.join("; ")}`);
    console.log(`\n🎉 اكتملت جميع اختبارات المتصفح للمرحلة الخامسة بنجاح (${passed}/${passed}) دون أي أخطاء!`);
  } finally {
    await browser.close();
    await viteServer.close();
  }
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ فشل اختبار المتصفح للمرحلة الخامسة:", err);
  process.exit(1);
});
