import { createPlaywrightRouter } from 'crawlee';
import { sleep } from 'crawlee';
import { waitForCloudflareTurnstile } from './turnstile.js';

export const router = createPlaywrightRouter();

router.addDefaultHandler(async ({ page, log, enqueueLinks }) => {
    log.info(`Click search button`);

    await page.waitForSelector('button#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll');
    await page.click('button#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll');

    await page.click('button[data-testid="search-button"]');

    // Wait for search results to load
    await page.waitForSelector('a.listing-card');

    // Get the first listing card URL and enqueue it
    const firstListingUrl = await page.$eval('a.listing-card', (el) => (el as HTMLAnchorElement).href);
    await enqueueLinks({
        urls: [firstListingUrl],
        label: 'DETAIL',
    });
});

router.addHandler('DETAIL', async ({ page, log }) => {
    log.info(`Processing listing detail page`);

    // Find the contact heading to use as reference for Turnstile checkbox position
    const contactHeading = page.locator('h5.card-title:has-text("Lépj kapcsolatba a hirdetővel")').first();
    await contactHeading.waitFor({ state: 'visible', timeout: 10000 });
    log.info('Found contact heading');

    // Wait for and click the visible reveal button
    const revealButton = page.locator('button[data-testid="reveal-phone-number-button"]:visible').first();
    await revealButton.waitFor({ state: 'visible' });
    await revealButton.click();

    // Handle Cloudflare Turnstile challenge if present
    // Pass the contact heading so we can calculate where to click relative to it
    const success = await waitForCloudflareTurnstile(page, contactHeading);

    if (success) {
        const phoneNumber = await page.$eval('a[data-testid="phone-number"]', (el) => el.textContent);
        log.info(`Phone number: ${phoneNumber}`);
    } else {
        log.error('Failed to pass Turnstile challenge');
    }

    await sleep(60000);
});
