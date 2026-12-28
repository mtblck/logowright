/** Logowright's own browser checks, run by `site-kit verify` after the ones every site gets. */

/** Logowright's kit pictures step with the arrows and say which is showing; on a phone the brands are a listbox. */
export default async function logowright({ newContext, base, ok, fail }) {
  const problems = []
  const context = await newContext({ viewport: { width: 1280, height: 800 } })
  const page = await context.newPage()
  await page.goto(`${base}/skills/logowright/kit/`, { waitUntil: 'networkidle' })
  const opener = page.locator('.lw-pic').first()
  await opener.click()
  const box = page.locator('dialog.lw-lightbox')
  const status = box.getByRole('status')
  await page.keyboard.press('ArrowRight')
  if (!/^Icons, 2 \/ 9$/.test(((await status.textContent()) ?? '').trim())) problems.push(`the lightbox said "${await status.textContent()}" after one step`)
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Escape')
  if (await box.isVisible()) problems.push("Escape doesn't close the lightbox")
  if (!(await opener.evaluate((el) => el === document.activeElement))) problems.push("closing the lightbox doesn't give focus back")

  await page.setViewportSize({ width: 390, height: 844 })
  const home = await page.goto(`${base}/skills/logowright/examples/`, { waitUntil: 'networkidle' })
  const picker = page.locator('.lw-picker-button')
  if (!home.ok() || !(await picker.count())) problems.push('no brand picker on the examples page')
  else {
    const before = await picker.textContent()
    await picker.press('ArrowDown')
    await page.keyboard.press('End')
    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    const after = await picker.textContent()
    if (before === after) problems.push(`picking the next brand left it on ${after}`)
    if (!(await picker.evaluate((el) => el === document.activeElement))) problems.push("picking a brand doesn't give focus back to the button")
  }
  if (problems.length) fail(`logowright: ${problems.join('; ')}`)
  else ok("Logowright's lightbox and brand picker work from the keyboard")
  await context.close()
}
