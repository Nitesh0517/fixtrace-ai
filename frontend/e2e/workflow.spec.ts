import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEMO_IMG_DIR = path.resolve(__dirname, "../../demo/sample-data/images");

test.describe("FIXTRACE Complete 12-Step E2E Workflow & Responsive Audit", () => {
  test("runs full authority -> AI verification -> human review -> inspection -> alert -> PDF workflow", async ({
    page,
  }) => {
    const uniqueTitle = `E2E Speed Sign Audit ${Date.now()}`;

    // 1. Authenticate cleanly (supports both clean Production bootstrap and Demo Mode)
    const health = await (await page.request.get("/api/health")).json();
    await page.goto("/login");
    if (health.needs_bootstrap) {
      await page.getByRole("button", { name: "Create Account" }).click();
      await page.locator("#auth-fullname").fill("E2E Authority Officer");
      await page.locator("#auth-email").fill(`e2e.${Date.now()}@pwd.gov.in`);
      await page.locator("#auth-password").fill("FixtraceProd!2027");
      await page.locator("#auth-role").selectOption("authority");
      await page.getByRole("button", { name: "Register Account" }).click();
    } else {
      await page.locator("#auth-email").fill("authority@fixtrace.gov.in");
      await page.locator("#auth-password").fill("Fixtrace@2027");
      await page.getByRole("button", { name: /Sign In to Mission Control/i }).click();
    }
    await page.waitForURL("**/app/dashboard");
    await expect(page.getByRole("heading", { name: "Intelligence Overview" })).toBeVisible();

    // 2 & 3. Register dangerous road location + create speed-related intervention
    await page.goto("/app/interventions");
    await page.getByRole("button", { name: /Register Intervention/i }).click();
    await page.locator('input[name="title"]').fill(uniqueTitle);
    await page.locator('input[name="identified_hazard"]').fill("Missing 40 km/h sign near rural school gate");
    await page.locator('input[name="expected_outcome"]').fill("Install IRC-67 40 km/h speed limit sign");
    await page.locator('input[name="location_name"]').fill("NH-32 E2E Test Approach KM-9");
    await page.locator('input[name="road_type"]').fill("4-Lane Divided");
    await page.getByRole("button", { name: /Create Intervention/i }).click();

    await expect(page.getByText(uniqueTitle)).toBeVisible();

    // Capture the generated intervention row code & open its Verification link via detail modal
    const row = page.locator("tr", { hasText: uniqueTitle });
    const createdCode = (await row.locator("td").first().innerText()).split("\n")[0].trim();
    await row.getByRole("button", { name: new RegExp(`View details for ${createdCode}`) }).click();
    await expect(page.getByText(/8-Stage Intervention Accountability Lifecycle/i)).toBeVisible();
    await page.getByRole("link", { name: /Open AI Verification/i }).click();
    await page.waitForURL("**/app/verification?interventionId=*");
    await expect(page.getByRole("heading", { name: "AI Verification Center" })).toBeVisible();

    // 4 & 5. Upload BEFORE and AFTER implementation evidence + run AI-assisted verification
    await page.getByRole("button", { name: "Before Photo" }).click();
    await page
      .locator('input[type="file"][aria-label="Upload evidence photograph"]')
      .setInputFiles(path.join(DEMO_IMG_DIR, "INT-001_before.jpg"));
    await expect(page.getByText(/Before-intervention photograph uploaded/i)).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: /After Photo \(Run AI\)/i }).click();
    await page
      .locator('input[type="file"][aria-label="Upload evidence photograph"]')
      .setInputFiles(path.join(DEMO_IMG_DIR, "INT-001_after.jpg"));
    await expect(page.getByText(/AI verification completed/i)).toBeVisible({ timeout: 20_000 });

    // 6. Verify uncertainty warnings & epistemic strip are displayed
    await expect(page.getByText(/Not Established by Photo Alone/i)).toBeVisible();
    await expect(page.getByText(/UNVALIDATED ON REAL INDIAN ROADS/i)).toBeVisible();

    // 7. Approve through authorized human review
    await page.locator("#human-review-notes").fill("E2E authority verified 40 km/h sign visibility.");
    await page.getByRole("button", { name: /Save Human Review Decision/i }).click();
    await expect(page.getByText(/Human verification review saved to audit trail/i)).toBeVisible();

    // 8, 9 & 10. Log follow-up damaged inspection -> auto-generates maintenance alert
    await page.goto("/app/inspections");
    const inspSelect = page.locator("form select").first();
    const optionVal = await inspSelect.locator("option", { hasText: createdCode }).getAttribute("value");
    expect(optionVal).toBeTruthy();
    await inspSelect.selectOption(optionVal!);
    await page.locator("form select").nth(1).selectOption("damaged");
    await page
      .getByPlaceholder(/Describe sign legibility/i)
      .fill("E2E monsoon wind bent signpost during follow-up inspection.");
    await page.getByRole("button", { name: /Save Inspection Record/i }).click();
    await expect(page.getByText(/maintenance alert generated automatically/i)).toBeVisible();

    // 11. Assign maintenance responsibility on Alerts page
    await page.goto("/app/alerts");
    const alertCard = page.locator("div.rounded-xl", { hasText: createdCode }).first();
    await expect(alertCard).toBeVisible();
    await alertCard.getByRole("button", { name: /Assign Crew/i }).click();
    await expect(page.getByText(/Alert status updated/i)).toBeVisible();

    // 12. Verify PDF report preview & export endpoint returns real PDF
    await page.goto("/app/reports");
    const repSelect = page.locator("select").first();
    const repVal = await repSelect.locator("option", { hasText: createdCode }).getAttribute("value");
    await repSelect.selectOption(repVal!);
    await expect(page.getByRole("heading", { name: uniqueTitle })).toBeVisible();

    const pdfResp = await page.request.get(`/api/reports/export/${repVal}`);
    expect(pdfResp.status()).toBe(200);
    expect(pdfResp.headers()["content-type"]).toContain("application/pdf");

    // Cleanup E2E test record via UI Delete button
    await page.goto("/app/interventions");
    const cleanupRow = page.locator("tr", { hasText: createdCode });
    await cleanupRow.getByRole("button", { name: new RegExp(`Delete ${createdCode}`) }).click();
    await page.getByRole("button", { name: /Confirm Delete/i }).click();
    await expect(page.getByText(/Intervention deleted/i)).toBeVisible();
  });

  test("checks desktop and mobile responsiveness without horizontal overflow", async ({ page }) => {
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      for (const route of ["/", "/app/dashboard", "/app/map", "/app/verification", "/app/analytics"]) {
        await page.goto(route);
        await page.waitForTimeout(400);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `Overflow on ${route} at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(2);
      }
    }
  });
});
