// What every bot with friends does before a round: over to Multiplayer, a name, a room, and in through the link or the code.
/** The map for friends, unless it is on the screen already. */
export async function toCrew(page) {
  if (!(await page.isVisible('.crewmap'))) await page.click('.mapturn button:has-text("Multiplayer")');
  await page.waitForSelector('.crewcard');
}
/** Turns the panel over, changes who you are, and turns it back. */
export async function dressAs(page, name, { fish, paint } = {}) {
  await page.click('.seat.you');
  await page.fill('#party-name', name);
  await page.press('#party-name', 'Enter');
  if (fish) await page.click(`.fish:has-text("${fish}")`);
  if (paint) await page.click(paint);
  await page.click('.topline >> text=Done');
}
/** Picks a mode, and with `stop` a pearl by its name. */
export async function choose(page, mode, stop) {
  if (mode) await page.click(`.crewcard .moderow >> text="${mode}"`);
  if (stop) await page.locator(`:is(.node, .seamap):has-text("${stop}")`).evaluate((b) => b.click());
}
/** Opens a room and says its code. */
export async function openRoom(page, name, mode, look) {
  await toCrew(page);
  await dressAs(page, name, look);
  await choose(page, mode);
  await page.click('.stoprow >> text="Invite friends"');
  return codeOf(page);
}
export async function codeOf(page) {
  await page.waitForSelector('.codechip', { timeout: 30000 });
  return page.textContent('.codechip .bigcode');
}
/** In through the link this page was opened with. */
export async function joinRoom(page, name, look) {
  await page.waitForSelector('.crewcard');
  await dressAs(page, name, look);
  await page.click('.stoprow >> text="Join"');
  await page.waitForSelector('.codechip', { timeout: 30000 });
}
/** Everybody gets ready, and is soon in the water. */
export async function start(host, pages = [host]) {
  for (const p of new Set([host, ...pages])) await p.click('.stoprow >> text="Ready"');
  for (const p of pages) await p.waitForFunction(() => inkfish2.party.match && !document.querySelector('.crewmap'), null, { timeout: 30000 });
}
