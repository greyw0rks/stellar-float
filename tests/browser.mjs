import { chromium } from "playwright";
import assert from "node:assert/strict";
const url =
  process.env.BASE_URL || "https://stellar-float-greyw0rks.vercel.app";
const browser = await chromium.launch();
try {
  const t = await browser.newPage({ viewport: { width: 1440, height: 850 } });
  const errors = [];
  t.on("pageerror", (e) => errors.push(e.message));
  t.setDefaultTimeout(65000);
  const btn = (name) => t.getByRole("button", { name, exact: true });
  async function act(button, expected) {
    await button.click();
    await t.getByRole("status").filter({ hasText: expected }).waitFor();
    console.log(expected);
  }
  const fund = () => act(btn("Fund wallet"), "Fund wallet confirmed");
  const select = async (id) =>
    t.getByLabel("Wallet", { exact: true }).selectOption(id);
  await t.goto(url);
  await t.locator("h1").waitFor();
  await t.setViewportSize({ width: 390, height: 844 });
  assert(
    await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await t.goto(url + "/app");
  await t.getByText(/Circle testnet USDC · Demo keys/).waitFor();
  assert(
    await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await t.setViewportSize({ width: 1440, height: 850 });
  await fund();
  await act(btn("Create organization"), "Create organization confirmed");
  await act(btn("Deposit & allocate"), "Deposit confirmed");
  await t.getByText("400.00", { exact: true }).waitFor();
  await select("B");
  await fund();
  await select("A");
  await act(btn("Approve & pay"), "Payment confirmed");

  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
