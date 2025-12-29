import { Page } from 'playwright';
import { randomInt } from 'crypto';

export async function waitForCloudflareTurnstile(page: Page, contactHeading: any): Promise<boolean> {
  console.log('→ Waiting for Cloudflare Turnstile challenge...');

  try {
    // Wait a moment for the Turnstile widget to appear after clicking reveal button
    await page.waitForTimeout(2000);

    // Get the contact heading element's position as reference point
    const headingBox = await contactHeading.boundingBox();

    if (!headingBox) {
      console.log('× Could not get contact heading position');
      return false;
    }

    console.log(`→ Contact heading position: ${JSON.stringify(headingBox)}`);

    // The Turnstile checkbox is about 7 line heights BELOW the heading
    // and 2x line heights to the RIGHT
    // Assuming line height is approximately equal to the heading's height
    const checkboxX = headingBox.x + (headingBox.height * 2); // 2x line heights to the right
    const checkboxY = headingBox.y + headingBox.height + (headingBox.height * 7); // 7x line heights below

    console.log(`→ Calculated Turnstile checkbox position: (${checkboxX}, ${checkboxY})`);

    // Small random human-like delay
    await page.waitForTimeout(1800 + randomInt(1200));

    // Add small random offset for human-like behavior
    const offsetX = randomInt(10) - 5; // -5 to +5 pixels
    const offsetY = randomInt(10) - 5;

    const finalX = checkboxX + offsetX;
    const finalY = checkboxY + offsetY;

    console.log(`→ Clicking at: (${finalX}, ${finalY})`);
    await page.mouse.click(finalX, finalY);
    console.log('✓ Clicked Turnstile checkbox');

    const clicked = true;

    if (clicked) {
      console.log('→ Waiting for challenge to be verified...');

      // Wait for the phone number to become visible (this means challenge passed)
      try {
        await page.waitForSelector('a[data-testid="phone-number"]', {
          state: 'visible',
          timeout: 15000
        });
        console.log('✓ Turnstile challenge passed successfully! Phone number is visible.');
        return true;
      } catch (err) {
        console.log('× Phone number did not become visible after clicking Turnstile');

        // Check if challenge elements are still there
        const stillThere = await page.locator('div[data-details-page--phone-number-target="turnstile"]').isVisible({ timeout: 2000 }).catch(() => false);

        if (!stillThere) {
          console.log('✓ Challenge elements removed, assuming success');
          return true;
        }

        console.log('× Challenge verification failed');
        return false;
      }
    }

    return false;
  } catch (err) {
    console.log('× Error during Turnstile interaction:', (err as Error).message);
    return false;
  }
}
