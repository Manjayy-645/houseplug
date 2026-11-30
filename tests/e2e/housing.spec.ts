import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
const listing = "20000000-0000-4000-8000-000000000001";
const sessions = JSON.parse(process.env.HOUSEPLUG_TEST_SESSIONS || "{}");
test("any signed-in student can submit a priced housing service; contact opens after review", async ({ page }) => {
  await login(page.context(), "student");
  const payload = { business_name: "Campus Move Help", category: "moving", university: "uniport", description: "Help moving boxes and bags between lodges near campus.", pricing_type: "starting_from", price_amount: 5000, price_unit: "per trip", whatsapp_number: "08012345678" };
  const created = await page.request.post("/api/services", { headers: { origin: "http://127.0.0.1:3100" }, data: payload });
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  await page.context().clearCookies();
  await page.goto("/services");
  await expect(page.getByText("Campus Move Help")).toHaveCount(0);
  await login(page.context(), "admin");
  const approved = await page.request.patch(`/api/admin/suppliers/${id}`, { headers: { origin: "http://127.0.0.1:3100" }, data: { approved: true, days: 365, evidence_reference: "local fixture review", safety_requirements: "Secure loads and agree the route and full fee before the trip.", service_hours: "Confirm with provider" } });
  expect(approved.status()).toBe(200);
  await page.context().clearCookies();
  await page.goto("/services");
  await expect(page.getByText("Campus Move Help")).toBeVisible();
  await page.getByRole("link", { name: "View service details" }).click();
  const href = await page.getByRole("link", { name: "Chat with provider on WhatsApp" }).getAttribute("href");
  expect(href).toContain("wa.me/2348012345678");
  expect(decodeURIComponent(href!)).toContain(`/services/${id}`);
});
test("legacy room stays discoverable with its listed rent and direct agent contact", async ({ page }) => {
  await page.goto("/listing/20000000-0000-4000-8000-000000000005");
  await expect(page.getByText("₦85,000").first()).toBeVisible();
  await expect(page.getByText(/not yet confirmed/i).first()).toBeVisible();
  await expect(page.getByText("Price advertised by agent. Additional fees may apply. Confirm the full cost directly with the agent.").first()).toBeVisible();
  const link = page.getByRole("link", { name: "Chat With Agent on WhatsApp" }).first();
  await expect(link).toBeVisible();
  expect(await link.getAttribute("href")).toContain("wa.me/2348012345678");
});
async function login(context: any, role: string) {
  const session = sessions[role];
  await context.addCookies([
    {
      name: "sb-127-auth-token",
      value:
        "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url"),
      domain: "127.0.0.1",
      path: "/",
    },
  ]);
}
test("mobile homepage has exact positioning, honest totals, accessible search and no overflow", async ({
  page,
}) => {
  const stylesheetFailures: string[] = [];
  const renderingErrors: string[] = [];
  page.on("response", (r) => {
    if (r.request().resourceType() === "stylesheet" && r.status() >= 400)
      stylesheetFailures.push(`${r.status()} ${r.url()}`);
  });
  page.on("requestfailed", (r) => {
    if (r.resourceType() === "stylesheet") stylesheetFailures.push(r.url());
  });
  page.on("pageerror", (e) => renderingErrors.push(e.message));
  for (const width of [320, 360, 375, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: "Find a Room Near Campus Without the Stress.",
      }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await expect(page.getByText("Advertised first-payment estimate: ₦400,000")).toBeVisible();
    await expect(page.getByText("500+ Verified Listings")).toHaveCount(0);
    if (width < 768)
      await expect(
        page.getByRole("navigation", { name: "Mobile navigation" }),
      ).toBeVisible();
    await expect(
      page.getByRole("img", { name: "Campus surroundings", exact: true }),
    ).toBeVisible();
    const menu = page.getByRole("button", { name: "Open main menu" });
    if (width < 1024) await expect(menu).toBeVisible();
    else await expect(menu).toBeHidden();
    await expect(
      page.locator("header").getByRole("link", { name: "Sign Up", exact: true }),
    ).toBeVisible();
    const headerLinks = await page
      .locator("header a:visible")
      .evaluateAll((links) =>
        links.map((link) => {
          const rect = link.getBoundingClientRect();
          return { left: rect.left, right: rect.right };
        }),
      );
    for (const link of headerLinks) {
      expect(link.left).toBeGreaterThanOrEqual(0);
      expect(link.right).toBeLessThanOrEqual(width);
    }
    if (width === 768) {
      await menu.click();
      await expect(
        page.getByRole("navigation", { name: "Mobile menu" }).getByRole("link", { name: "Browse Listings" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Close main menu" }).click();
    }
    expect(
      await page
        .getByRole("img", { name: "Campus surroundings", exact: true })
        .evaluate((i: HTMLImageElement) => i.naturalWidth),
    ).toBeGreaterThan(0);
    const brand = await page.evaluate(() => ({
      font: getComputedStyle(document.body).fontFamily,
      weight: getComputedStyle(document.querySelector("h1")!).fontWeight,
      hero: getComputedStyle(
        document.querySelector('[aria-label="Find student housing"]')!,
      ).backgroundColor,
      radius: parseFloat(
        getComputedStyle(
          document.querySelector(
            'form[aria-label="Find student accommodation"]',
          )!,
        ).borderRadius,
      ),
      sheets: document.styleSheets.length,
    }));
    expect(brand.font).toContain("Inter");
    expect(Number(brand.weight)).toBeGreaterThanOrEqual(800);
    expect(brand.hero).toBe("rgb(27, 67, 50)");
    expect(brand.radius).toBeGreaterThanOrEqual(24);
    expect(brand.sheets).toBeGreaterThan(0);
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(accessibility.violations).toEqual([]);
    await page.screenshot({
      path: `test-results/home-${width}.png`,
      fullPage: true,
    });
  }
  expect(stylesheetFailures).toEqual([]);
  expect(renderingErrors).toEqual([]);
});
test("restored hero search preserves campus, area, room type and total-budget filters", async ({
  page,
}) => {
  await page.goto("/");
  const form = page.getByRole("form", { name: "Find student accommodation" });
  await form.locator('[name="university"]').selectOption("uniport");
  await form.locator('[name="q"]').fill("Aluu");
  await form.locator('[name="room_type"]').selectOption("self_con");
  await form.locator('[name="max_total"]').fill("450000");
  await form.getByRole("button", { name: "Find Available Rooms" }).click();
  await expect(page).toHaveURL(/\/browse\?/);
  const url = new URL(page.url());
  expect(Object.fromEntries(url.searchParams)).toMatchObject({
    university: "uniport",
    q: "Aluu",
    room_type: "self_con",
    max_total: "450000",
  });
  await expect(page.getByText("Advertised first-payment estimate: ₦400,000")).toBeVisible();
});
test("total budget filtering, single occupancy and no synthetic inventory", async ({
  page,
}) => {
  await page.goto("/browse?university=uniport&max_total=300000");
  await expect(
    page.getByText("No confirmed rooms match these filters.", { exact: false }),
  ).toBeVisible();
  await page.goto("/browse?university=uniport&max_total=450000");
  await expect(page.getByText("Advertised first-payment estimate: ₦400,000")).toBeVisible();
  await page.goto(`/listing/${listing}`);
  await expect(
    page.getByText("Advertised first-payment estimate: ₦400,000").first(),
  ).toBeVisible();
  await expect(page.getByText("Split:", { exact: false })).toHaveCount(0);
  await expect(page.getByText("Private fixture address")).toHaveCount(0);
  await expect(page.getByText("No agent fee for this listing")).toHaveCount(0);
  await expect(
    page.getByText("Agency fee: ₦150,000", { exact: false }),
  ).toBeVisible();
  await expect(page.getByText("Immediate", { exact: true })).toHaveCount(0);
  const demo = await page.goto("/listing/1");
  expect(demo?.status()).toBe(404);
});
// This reader is deliberately restricted to the disposable local test gateway.
async function fixtureRows(
  request: import("@playwright/test").APIRequestContext,
  path: string,
) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (
    !base ||
    new URL(base).hostname !== "127.0.0.1" ||
    new URL(base).port !== "54421"
  )
    throw Error("Disposable QA database required");
  const response = await request.get(`${base}/rest/v1/${path}`, {
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

test("a guest contacts the responsible agent directly on WhatsApp without a request or assignment", async ({
  page,
  context,
  request,
}) => {
  test.setTimeout(90_000);
  const snapshot = async () => ({
    requests: await fixtureRows(
      request,
      "housing_requests?select=id,status,assigned_agent_id&order=id",
    ),
    events: await fixtureRows(request, "lead_events?select=id,event&order=id"),
    outbox: await fixtureRows(
      request,
      "notification_outbox?select=id,event&order=id",
    ),
  });
  const before = await snapshot();
  const baseline = (
    await fixtureRows(
      request,
      `listings?select=whatsapp_clicks&id=eq.${listing}`,
    )
  )[0].whatsapp_clicks;
  await context.route("https://wa.me/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<p>Local WhatsApp link test. No message sent.</p>",
    }),
  );
  const formRequests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/housing-requests") && r.method() === "POST")
      formRequests.push(r.url());
  });
  let clicks = 0;
  for (const width of [320, 375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/browse?university=uniport&max_total=450000");
    await page
      .getByRole("link", { name: "View Room Details", exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`/listing/${listing}$`));
    await expect(
      page.getByText(
        "HousePlug cannot read or monitor your private WhatsApp conversations.",
        { exact: false },
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: /Submit Housing Request|Book inspection|Confirm inspection/i,
      }),
    ).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    const cta = page.getByTestId(
      width < 1024 ? "listing-whatsapp-sticky" : "listing-whatsapp-desktop",
    );
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAccessibleName("Chat With Agent on WhatsApp");
    const url = new URL((await cta.getAttribute("href"))!);
    expect(url.origin).toBe("https://wa.me");
    expect(url.pathname).toBe("/2348012345678");
    const message = url.searchParams.get("text")!;
    expect(message).toContain("Test fixture room");
    expect(message).toContain(`Listing reference: ${listing}`);
    expect(message).toContain(`https://www.houseplug.ng/listing/${listing}`);
    const html = await page.content();
    expect(html).not.toContain("08087654321");
    expect(html).not.toContain("agent@example.invalid");
    const [popup] = await Promise.all([
      page.waitForEvent("popup"),
      cta.click(),
    ]);
    await popup.waitForLoadState();
    expect(new URL(popup.url()).pathname).toBe("/2348012345678");
    await popup.close();
    clicks++;
    await expect
      .poll(
        async () =>
          (
            await fixtureRows(
              request,
              `listings?select=whatsapp_clicks&id=eq.${listing}`,
            )
          )[0].whatsapp_clicks,
      )
      .toBe(baseline + clicks);
    await page.screenshot({
      path: `test-results/direct-contact-${width}.png`,
      fullPage: true,
    });
  }
  await expect
    .poll(
      async () =>
        (
          await fixtureRows(
            request,
            `listings?select=whatsapp_clicks&id=eq.${listing}`,
          )
        )[0].whatsapp_clicks,
    )
    .toBe(baseline + 3);
  await expect
    .poll(
      async () =>
        (
          await fixtureRows(
            request,
            `funnel_events?select=event&event=eq.whatsapp_click&listing_id=eq.${listing}`,
          )
        ).length,
    )
    .toBe(1);
  expect(await snapshot()).toEqual(before);
  expect(formRequests).toEqual([]);
  for (const event of [
    "qualified_enquiry_created",
    "inspection_confirmed",
    "rental_outcome_confirmed",
  ]) {
    const forged = await page.request.post("/api/funnel-events", {
      headers: { Origin: new URL(page.url()).origin },
      data: { event, session_id: randomUUID(), listing_id: listing },
    });
    expect(forged.status()).toBe(400);
  }
});

test("WhatsApp navigation survives tracking failure and never becomes a booking form", async ({
  page,
  context,
}) => {
  await context.route("https://wa.me/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<p>Local WhatsApp test</p>",
    }),
  );
  await page.route("**/api/funnel-events", (route) => route.abort());
  await page.route("**/*", (route) =>
    route.request().method() === "POST" &&
    route.request().headers()["next-action"]
      ? route.abort()
      : route.fallback(),
  );
  await page.goto(`/listing/${listing}`);
  const cta = page.getByTestId("listing-whatsapp-desktop");
  const [popup] = await Promise.all([page.waitForEvent("popup"), cta.click()]);
  await popup.waitForLoadState();
  expect(new URL(popup.url()).hostname).toBe("wa.me");
  await popup.close();
  await expect(page).toHaveURL(new RegExp(`/listing/${listing}$`));
  await expect(
    page.getByRole("button", { name: /submit|book|confirm inspection/i }),
  ).toHaveCount(0);
});

test("unpublished and expired contacts stay private; missing WhatsApp has an honest empty state", async ({
  page,
}) => {
  for (const id of [
    "20000000-0000-4000-8000-000000000002",
    "20000000-0000-4000-8000-000000000004",
  ]) {
    await page.goto(`/listing/${id}`);
    await expect(page.locator("a[data-listing-whatsapp]")).toHaveCount(0);
    expect(await page.content()).not.toContain("08087654321");
  }
  await page.goto("/listing/20000000-0000-4000-8000-000000000003");
  await expect(
    page
      .getByText("Agent WhatsApp contact is not available for this listing.")
      .first(),
  ).toBeVisible();
  await expect(page.locator("a[data-listing-whatsapp]")).toHaveCount(0);
  await expect(page.locator('a[href^="https://wa.me/"]')).toHaveCount(0);
});

test("guest request persists, returns reference, and is idempotent", async ({
  page,
}) => {
  await page.goto("/housing-assistance");
  await page.getByLabel("Campus", { exact: true }).selectOption("uniport");
  await page.getByLabel("Preferred area", { exact: true }).fill("Aluu");
  await page
    .getByLabel("Total move-in budget (₦)", { exact: true })
    .fill("400000");
  await page.getByLabel("Move-in date", { exact: true }).fill("2099-01-01");
  await page.getByLabel("Your name", { exact: true }).fill("Fixture Student");
  await page
    .getByLabel("Phone or WhatsApp number", { exact: true })
    .fill("08012345678");
  await page
    .getByLabel("I agree to HousePlug using my contact details", {
      exact: false,
    })
    .check();
  const result = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/housing-requests") &&
      r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Submit Housing Request" }).click();
  const response = await result;
  expect(response.status()).toBe(201);
  const saved = await response.json();
  expect(saved.reference).toMatch(/^HP-/);
  await expect(page.getByText("Your request is saved")).toBeVisible();
  await page.screenshot({
    path: "test-results/request-success.png",
    fullPage: true,
  });
  const requestBody = response.request().postDataJSON();
  const retry = await page.request.post("/api/housing-requests", {
    headers: { Origin: new URL(page.url()).origin },
    data: requestBody,
  });
  expect(retry.status()).toBe(201);
  expect((await retry.json()).reference).toBe(saved.reference);
  const legacy = await page.request.post("/api/housing-requests", {
    headers: { Origin: new URL(page.url()).origin },
    data: {
      ...requestBody,
      submission_key: randomUUID(),
      listing_id: "20000000-0000-4000-8000-000000000005",
      contact_phone: "08087654321",
    },
  });
  expect(legacy.status()).toBe(201);
  expect((await legacy.json()).reference).toMatch(/^HP-/);
});
test("optional assistance needs no agent assignment; private requests stay authorized", async ({
  browser,
  baseURL,
}) => {
  const admin = await browser.newContext();
  await login(admin, "admin");
  const p = await admin.newPage();
  await p.goto("/admin/requests");
  await expect(
    p.getByRole("heading", { name: "Student Housing Requests", exact: true }),
  ).toBeVisible();
  await p.getByRole("button", { name: /^All \(/ }).click();
  await expect(
    p.getByText("Fixture Student", { exact: false }).first(),
  ).toBeVisible();
  const id = await p
    .locator("[data-request-id]")
    .filter({ hasText: "08012345678" })
    .first()
    .getAttribute("data-request-id");
  expect(id).toBeTruthy();
  const other = await browser.newContext();
  await login(other, "other");
  const g = await other.newPage();
  const denied = await g.request.patch(
    `${baseURL}/api/housing-requests/${id}`,
    { headers: { Origin: baseURL! }, data: { status: "qualified" } },
  );
  expect(denied.status()).toBe(404);
  const qualified = await p.request.patch(`/api/housing-requests/${id}`, {
    headers: { Origin: baseURL! },
    data: {
      status: "qualified",
    },
  });
  expect(qualified.status()).toBe(200);
  const appointment = await p.request.patch(`/api/housing-requests/${id}`, {
    headers: { Origin: baseURL! },
    data: { status: "inspection_confirmed" },
  });
  expect(appointment.status()).toBe(400);
  const matched = await p.request.post(`/api/housing-requests/${id}/matches`, {
    headers: { Origin: baseURL! },
    data: { listing_ids: [listing] },
  });
  expect(matched.status()).toBe(200);
  const matchResponse = await p.request.get(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/housing_request_matches?lead_id=eq.${id}&select=listing_id`,
    {
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: `Bearer ${sessions.admin.access_token}`,
      },
    },
  );
  expect(matchResponse.status()).toBe(200);
  expect(await matchResponse.json()).toEqual([{ listing_id: listing }]);
  const connected = await p.request.patch(
    `${baseURL}/api/housing-requests/${id}`,
    { headers: { Origin: baseURL! }, data: { status: "connected" } },
  );
  expect(connected.status()).toBe(200);
  await admin.close();
  await other.close();
});
test("canonical host, sitemap and guides do not expose previews or private request pages", async ({
  page,
}) => {
  const robots = await page.request.get("/robots.txt");
  expect(await robots.text()).toContain("https://www.houseplug.ng/sitemap.xml");
  const sitemap = await page.request.get("/sitemap.xml");
  const xml = await sitemap.text();
  expect(xml).not.toContain("vercel.app");
  expect(xml).not.toContain("/student/requests");
  expect(xml).not.toContain("/roommates/");
  expect(xml).toContain(`/listing/${listing}`);
  await page.goto("/guides/student-rental-fees-nigeria");
  await expect(
    page.getByRole("heading", {
      name: "Student rental fees explained",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    "https://www.houseplug.ng/guides/student-rental-fees-nigeria",
  );
});

test("national location routes show honest inventory and keep thin pages out of the sitemap", async ({
  page,
}) => {
  await page.goto("/university/uniport");
  await expect(page.getByRole("heading", { name: "Student accommodation near University of Port Harcourt" })).toBeVisible();
  await expect(page.getByText("Test fixture room")).toBeVisible();
  await expect(page.getByText("Legacy room with recorded rent")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.houseplug.ng/university/uniport",
  );
  expect(await page.locator("main").innerText()).not.toContain("08087654321");
  const schemas = await page.locator('script[type="application/ld+json"]').allInnerTexts();
  const breadcrumb = schemas.map((source) => JSON.parse(source))
    .find((schema) => schema["@type"] === "BreadcrumbList");
  expect(breadcrumb).toBeTruthy();
  expect(breadcrumb["@type"]).toBe("BreadcrumbList");
  expect(breadcrumb.itemListElement.at(-1).item).toBe(
    "https://www.houseplug.ng/university/uniport",
  );
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/university/uniport");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: `test-results/national-seo-after-${width}.jpg`,
      type: "jpeg",
      quality: 72,
      fullPage: true,
    });
  }

  await page.goto("/student-housing/uniport");
  await expect(page).toHaveURL(/\/university\/uniport$/);
  await page.goto("/university/uniport/aluu");
  await expect(page.getByText("Test fixture room")).toBeVisible();
  await expect(page.getByText("Legacy room with recorded rent")).toBeVisible();
  await expect(page.getByText("Private draft fixture")).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.goto("/student-housing/uniport/aluu");
  await expect(page).toHaveURL(/\/university\/uniport\/aluu$/);
  await page.goto("/student-housing-nigeria");
  await expect(page.getByRole("heading", { name: "Student housing in Nigeria" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.goto("/student-housing/rivers");
  await expect(page.getByRole("heading", { name: "Student housing in Rivers State" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

  const sitemap = await page.request.get("/sitemap.xml");
  const xml = await sitemap.text();
  expect(xml).toContain("https://www.houseplug.ng/guides");
  expect(xml).not.toContain("https://www.houseplug.ng/university/uniport");
  expect(xml).not.toContain("https://www.houseplug.ng/student-housing-nigeria");
  expect(xml).not.toContain("/listing/20000000-0000-4000-8000-000000000003");
  const unpublished = await page.request.get("/university/rsu");
  expect(unpublished.status()).toBe(404);
  expect(unpublished.headers()["x-robots-tag"]).toContain("noindex");
  expect((await page.request.get("/university/no-such-campus")).status()).toBe(404);
  expect((await page.request.get("/student-housing/no-such-state")).status()).toBe(404);
  await page.goto("/browse?page=999");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.houseplug.ng/browse?page=999",
  );
  await page.goto("/browse?page=02");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.houseplug.ng/browse",
  );
});

test("reviewed guide hub has crawlable guidance without an invented price range", async ({
  page,
}) => {
  await page.goto("/guides");
  await expect(page.getByRole("heading", { name: "Student housing guides" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Comparing UNIPORT housing areas" }).first(),
  ).toBeVisible();
  await page.getByRole("link", { name: "Comparing UNIPORT housing areas" }).first().click();
  await expect(page.getByRole("heading", { name: "Comparing UNIPORT housing areas" })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.houseplug.ng/guides/uniport-neighbourhood-comparison",
  );
});

test("location indexing uses agent availability without financial review and reacts to expiry", async ({ page }) => {
  test.skip(!process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("http://127.0.0.1:"), "Disposable local database only");
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const now = new Date();
  const current = {
    legacy_inventory: false, price_basis: "unconfirmed", rent_term_months: null,
    fees_complete: false, fee_items: [], last_fee_verified_at: null,
    price_verified_by: null,
    last_confirmed_at: now.toISOString(),
    availability_expires_at: new Date(now.getTime() + 14 * 86400000).toISOString(),
  };
  const one = await db.from("listings").update(current).eq("id", listing);
  expect(one.error).toBeNull();
  await page.goto("/university/uniport");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(await (await page.request.get("/sitemap.xml")).text()).not.toContain("/university/uniport</loc>");

  const secondId = "20000000-0000-4000-8000-000000000006";
  const two = await db.from("listings").insert({
    ...current, id: secondId, landlord_id: "10000000-0000-4000-8000-000000000003",
    title: "Second agent-advertised fixture", price_yearly: 260000, area: "Aluu", university: "uniport",
    status: "active", availability_state: "active", whatsapp_number: "08012345678",
  });
  expect(two.error).toBeNull();
  await page.goto("/university/uniport");
  await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute("content", /noindex/);
  await expect(page.getByText("Price advertised by agent. Additional fees may apply. Confirm the full cost directly with the agent.").first()).toBeVisible();
  await page.goto("/university/uniport/aluu");
  await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute("content", /noindex/);
  expect(await (await page.request.get("/sitemap.xml")).text()).toContain("/university/uniport/aluu</loc>");

  const unpublished = await db.from("listings").update({ status: "unavailable", availability_state: "paused" }).eq("id", secondId);
  expect(unpublished.error).toBeNull();
  await page.goto("/university/uniport");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(await (await page.request.get("/sitemap.xml")).text()).not.toContain("/university/uniport</loc>");

  const expired = await db.from("listings").update({ availability_expires_at: new Date(now.getTime() - 1000).toISOString() }).eq("id", listing);
  expect(expired.error).toBeNull();
  await page.goto("/university/uniport");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(await (await page.request.get("/sitemap.xml")).text()).not.toContain("/university/uniport</loc>");
});
