/**
 * @module scripts/tests/e2e-browser-verification.test
 * اختبارات متصفح تجريبي حقيقية (Headless Chromium via playwright-core) للمرحلة الرابعة:
 * 1. فتح والتفاعل مع النوافذ المفككة (ConfirmDialog, CircleModal, ChangeStudentStatusModal, DetailsModal, ExportOptionsModal).
 * 2. التنقل بين تبويبات الإعدادات (SettingsView)، تعديل اسم المجمع وتاريخ بداية الدورة وحفظهما والتحقق من التخزين المحلي والـ API المعزول.
 * 3. اختبار إنشاء وتنزيل ملف CSV فعلي (مع التحقق من وجود UTF-8 BOM والصفوف العربية).
 * 4. اختبار إنشاء وتنزيل ملف PDF فعلي عبر التحميل الكسول لـ html2pdf.js في متصفح Chromium والتحقق من ترويسة %PDF-1.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { createServer } from "vite";

const require = createRequire(import.meta.url);
const { chromium } = require("/usr/local/share/bun-global/node_modules/playwright-core");

const CHROME_PATH = "/root/.cache/puppeteer/chrome/linux-146.0.7680.31/chrome-linux64/chrome";

async function main() {
  console.log("🌐 بدء اختبارات المتصفح التجريبي الحقيقي (Headless Chromium E2E)...\n");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "tahbeer-e2e-"));
  const e2eHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Tahbeer Phase 4 E2E Harness</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/scripts/tests/e2e-harness.tsx"></script>
  </body>
</html>`;

  const viteServer = await createServer({
    root: process.cwd(),
    server: { port: 0, host: "127.0.0.1" },
    logLevel: "error",
    plugins: [
      {
        name: "tahbeer-e2e-html-route",
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (req.url === "/__e2e__" || req.url === "/__e2e__/") {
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
  const port = typeof address === "object" && address ? address.port : 3099;
  const baseUrl = `http://127.0.0.1:${port}/__e2e__`;

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const context = await browser.newContext({ acceptDownloads: true, locale: "ar-SA" });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on("pageerror", (err) => consoleErrors.push(err.message));

  // Intercept all /api/* calls so E2E tests NEVER touch production data
  let savedAcademicPayload = null;
  await page.route("**/api/**", async (route) => {
    const url = route.request().url();
    const method = route.request().method();
    if (url.includes("/api/academic-settings") && (method === "POST" || method === "PUT")) {
      savedAcademicPayload = JSON.parse(route.request().postData() || "{}");
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, settings: savedAcademicPayload }),
      });
      return;
    }
    if (url.includes("/api/admin/system/snapshots")) {
      await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
      return;
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });

  let passed = 0;
  try {
    await page.goto(baseUrl, { waitUntil: "networkidle" });

    // TEST 1: Settings Tabs Navigation & Editing/Saving
    const siteNameInput = page.locator('input[placeholder*="البراء بن مالك"]');
    await siteNameInput.waitFor({ state: "visible", timeout: 10000 });
    await siteNameInput.fill("مجمع تحبير 2.0 المحدث");
    const savedSiteName = await page.evaluate(() => localStorage.getItem("sms_site_name"));
    assert.equal(savedSiteName, "مجمع تحبير 2.0 المحدث");

    // Change academic start date and save
    const dateInput = page.locator('input[type="date"]').first();
    await dateInput.fill("2026-11-01");
    await page.getByRole("button", { name: /حفظ تاريخ بداية الدورة والشهر الأكاديمي/ }).click();
    await page.waitForFunction(
      () => localStorage.getItem("sms_academic_month_start_date") === "2026-11-01",
      { timeout: 8000 }
    );
    assert.equal(savedAcademicPayload?.academicMonthStartDate, "2026-11-01");

    // Switch through all Settings tabs
    await page.locator('[data-settings-tab="complex"]').click();
    await page.getByText("عزل وتفعيل المجمع السحابي").waitFor({ state: "visible" });
    await page.locator('[data-settings-tab="backup"]').click();
    await page.getByText("حالة قاعدة البيانات الحالية").waitFor({ state: "visible" });
    await page.locator('[data-settings-tab="cloud"]').click();
    await page.locator('[data-settings-tab="danger"]').click();
    await page.getByText("مسح شامل لجميع بيانات الموقع").waitFor({ state: "visible" });
    passed++;
    console.log("  ✅ [PASS] التصفح بين تبويبات SettingsView وتعديل الهوية والتقويم وحفظها بنجاح");

    // TEST 2: Real CSV Export from SettingsView Backup Tab
    await page.locator('[data-settings-tab="backup"]').click();
    const [settingsCsvDownload] = await Promise.all([
      page.waitForEvent("download", { timeout: 10000 }),
      page.getByRole("button", { name: /تحميل بيانات الطلاب كملف \(\.csv\)/ }).click(),
    ]);
    const settingsCsvPath = path.join(tmpDir, settingsCsvDownload.suggestedFilename());
    await settingsCsvDownload.saveAs(settingsCsvPath);
    const settingsCsvBuf = fs.readFileSync(settingsCsvPath);
    assert.equal(settingsCsvBuf[0], 0xef);
    assert.equal(settingsCsvBuf[1], 0xbb);
    assert.equal(settingsCsvBuf[2], 0xbf);
    const settingsCsvText = settingsCsvBuf.toString("utf8");
    assert.ok(settingsCsvText.includes("عمر خالد الحربي"), "Settings CSV must include student name");
    passed++;
    console.log(
      `  ✅ [PASS] تنزيل ملف CSV فعلي من تبويب النسخ الاحتياطي (${settingsCsvDownload.suggestedFilename()} · ${settingsCsvBuf.length} بايت)`
    );

    // TEST 3: Open & Interact with Extracted Feature Modals
    await page.getByTestId("open-confirm-modal").click();
    await page.getByText("تأكيد تجريبي").waitFor({ state: "visible" });
    await page.getByRole("button", { name: "تأكيد", exact: true }).click();
    assert.equal(await page.getByTestId("last-action").textContent(), "confirmed");

    await page.getByTestId("open-circle-modal").click();
    await page.getByText("تعديل الحلقة").waitFor({ state: "visible" });
    await page.getByRole("button", { name: "حفظ", exact: true }).click();
    assert.ok((await page.getByTestId("last-action").textContent())?.startsWith("saved-circle:"));

    await page.getByTestId("open-status-modal").click();
    await page.getByText("تعديل حالة الطالب / الطلاب").waitFor({ state: "visible" });
    await page.getByRole("button", { name: /تطبيق الحالة الآن/ }).click();
    assert.ok((await page.getByTestId("last-action").textContent())?.startsWith("saved-status:"));

    await page.getByTestId("open-export-options-modal").click();
    await page.getByText("خيارات تصدير التقرير اليومي").waitFor({ state: "visible" });
    await page.getByRole("button", { name: /تصدير التقرير/ }).click();
    assert.equal(await page.getByTestId("last-action").textContent(), "exported-options");
    passed++;
    console.log("  ✅ [PASS] فتح والتفاعل مع النوافذ المفككة (ConfirmDialog, CircleModal, ChangeStudentStatusModal, ExportOptionsModal)");

    // TEST 4: Real CSV & Real PDF Download from DetailsModal (Lazy html2pdf.js in Chromium!)
    await page.getByTestId("open-details-modal").click();
    await page.getByText("عمر خالد الحربي").first().waitFor({ state: "visible" });

    // Switch via DetailsModal tab arrows from "info" -> "curriculum" -> "attendance"
    const nextTabBtn = page.getByRole("button", { name: "التالي", exact: true });
    await nextTabBtn.click();
    await nextTabBtn.click();
    await page.getByText("تاريخ المواظبة والغياب").waitFor({ state: "visible" });

    // 4a. Real Attendance CSV download
    const [attCsvDownload] = await Promise.all([
      page.waitForEvent("download", { timeout: 10000 }),
      page.getByRole("button", { name: "CSV", exact: true }).click(),
    ]);
    const attCsvPath = path.join(tmpDir, attCsvDownload.suggestedFilename());
    await attCsvDownload.saveAs(attCsvPath);
    const attCsvBuf = fs.readFileSync(attCsvPath);
    assert.equal(attCsvBuf[0], 0xef);
    assert.equal(attCsvBuf[1], 0xbb);
    assert.equal(attCsvBuf[2], 0xbf);
    const attCsvText = attCsvBuf.toString("utf8");
    assert.ok(attCsvText.includes("التاريخ,الحالة,ملاحظات"));
    assert.ok(attCsvText.includes("2026-10-12,حاضر,أداء ممتاز في الحفظ"));
    passed++;
    console.log(
      `  ✅ [PASS] إنشاء وتنزيل ملف CSV فعلي لسجل حضور الطالب (${attCsvDownload.suggestedFilename()} · ${attCsvBuf.length} بايت)`
    );

    // 4b. Real PDF download via lazy-loaded html2pdf.js + html2canvas + jsPDF
    const [pdfDownload] = await Promise.all([
      page.waitForEvent("download", { timeout: 25000 }),
      page.getByRole("button", { name: "PDF", exact: true }).click(),
    ]);
    const pdfPath = path.join(tmpDir, pdfDownload.suggestedFilename());
    await pdfDownload.saveAs(pdfPath);
    const pdfBuf = fs.readFileSync(pdfPath);
    const pdfHeader = pdfBuf.subarray(0, 8).toString("ascii");
    assert.ok(pdfHeader.startsWith("%PDF-1."), `Expected valid %PDF-1.x header, got: ${pdfHeader}`);
    assert.ok(pdfBuf.length > 5000, `Expected non-empty PDF file >5KB, got ${pdfBuf.length} bytes`);
    passed++;
    console.log(
      `  ✅ [PASS] إنشاء وتنزيل ملف PDF فعلي عبر التحميل الكسول (${pdfDownload.suggestedFilename()} · ${(pdfBuf.length / 1024).toFixed(1)} KB · ترويسة ${pdfHeader.trim()})`
    );

    assert.equal(consoleErrors.length, 0, `Unexpected browser page errors: ${consoleErrors.join("; ")}`);
    console.log(`\n🎉 اكتملت جميع اختبارات المتصفح التجريبي الحقيقي بنجاح (${passed}/${passed}) دون أي أخطاء!`);
  } finally {
    await browser.close();
    await viteServer.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("❌ فشل اختبار المتصفح التجريبي:", err);
  process.exit(1);
});
