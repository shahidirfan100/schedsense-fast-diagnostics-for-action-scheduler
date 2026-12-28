const assert = require('node:assert/strict');
const { mkdirSync, unlinkSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { startBrowserQA } = require('./browser-qa.cjs');

async function main() {
	const fixtures = join(process.env.WP_ROOT, 'wp-content', 'mu-plugins');
	const fixture = join(fixtures, 'schedsense-test-admin-notice.php');
	mkdirSync(fixtures, { recursive: true });
	writeFileSync(fixture, `<?php
add_action( 'admin_notices', static function () {
	echo '<div id="schedsense-test-admin-notice" class="notice notice-warning is-dismissible"><p>Example theme notice</p></div>';
} );
`, { flag: 'wx' });

	let browser;
	let qa;
	let failed = true;
	try {
		browser = await chromium.launch({ channel: 'chrome', args: ['--disable-background-networking'] });
		const page = await browser.newPage({
			viewport: { width: 1280, height: 840 },
			reducedMotion: 'reduce'
		});
		const url = process.env.WP_URL;
		qa = await startBrowserQA(page, url, join(process.env.RUNNER_TEMP, 'schedsense-browser-evidence'));
		const plugin = url + '/wp-admin/tools.php?page=schedsense_diagnostics';
		await page.goto(url + '/wp-login.php?redirect_to=' + encodeURIComponent(plugin));
		await page.locator('#user_login').fill('auditadmin');
		await page.locator('#user_pass').fill('audit-only-password');
		await page.locator('#wp-submit').click();
		await page.waitForLoadState('networkidle');
		if (page.url() !== plugin) await page.goto(plugin);

		const tabs = page.locator('.schedsense-wrap .nav-tab-wrapper');
		for (const tab of ['Actions', 'Sources', 'Report', 'Overview']) {
			await tabs.getByRole('link', { name: tab, exact: true }).click();
			await page.waitForFunction(() => {
				const marker = document.querySelector('.schedsense-wrap > .wp-header-end');
				const notice = document.getElementById('schedsense-test-admin-notice');
				return marker && notice && notice.parentElement === marker.parentElement &&
					Boolean(marker.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING) &&
					notice.querySelector('.notice-dismiss');
			});
			if (tab === 'Actions') {
				await page.getByLabel('Exact group').fill('schedsense-ci');
				await page.getByRole('button', { name: 'Filter', exact: true }).click();
				assert((await page.locator('.schedsense-wrap').innerText()).includes('ci_failed'), 'Seeded failed action was not visible');
			}
			if (tab === 'Report') {
				const report = await page.locator('#schedsense-report').inputValue();
				assert(report.length > 0 && !report.includes('ci_private_argument'));
			}
			for (const width of [1440, 1024, 768, 390, 320]) {
				await page.setViewportSize({ width, height: 840 });
				await qa.inspect('.schedsense-wrap', tab.toLowerCase() + '-' + width);
				if (width === 390 && ['Actions', 'Sources'].includes(tab)) {
					const table = page.locator('.schedsense-table-wrap').first();
					await page.keyboard.press('Tab');
					await table.focus();
					assert(await table.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'), tab + ' table lacks keyboard focus');
					if (await table.evaluate(el => el.scrollWidth > el.clientWidth)) {
						await table.press('ArrowRight');
						await page.waitForFunction(() => document.querySelector('.schedsense-table-wrap').scrollLeft > 0);
					}
				}
			}
		}
		await page.setViewportSize({ width: 1280, height: 840 });

		const header = page.locator('.schedsense-header');
		const notice = page.locator('#schedsense-test-admin-notice');
		const headerBox = await header.boundingBox();
		const noticeBox = await notice.boundingBox();
		assert(noticeBox.y >= headerBox.y + headerBox.height);
		await page.screenshot({
			path: join(process.env.RUNNER_TEMP, 'schedsense-admin-ui.png'),
			clip: { ...headerBox, height: noticeBox.y + noticeBox.height - headerBox.y }
		});
		await notice.getByRole('button', { name: 'Dismiss this notice.' }).click();
		await notice.waitFor({ state: 'hidden' });

		const refresh = header.getByRole('button', { name: 'Refresh diagnostics' });
		for (const width of [1280, 1024, 768, 390, 320]) {
			await page.setViewportSize({ width, height: 840 });
			const check = await refresh.evaluate(button => {
				const icon = button.querySelector('.dashicons');
				const label = document.createRange();
				label.selectNode(button.lastChild);
				const center = element => {
					const { top, height } = element.getBoundingClientRect();
					return top + height / 2;
				};
				return {
					offset: Math.abs(center(icon) - center(label)),
					iconLineHeight: getComputedStyle(icon).lineHeight,
					overflow: button.scrollWidth > button.clientWidth
				};
			});
			assert.equal(check.iconLineHeight, '18px');
			assert(check.offset <= 2 && !check.overflow, JSON.stringify(check));
		}
		await page.keyboard.press('Tab');
		await refresh.focus();
		assert.equal(await refresh.evaluate(button => getComputedStyle(button).outlineColor), 'rgb(255, 255, 255)');
		await refresh.press('Enter');
		await page.getByText('Diagnostics refreshed.', { exact: true }).waitFor();
		await page.waitForLoadState('networkidle');
		failed = false;
		console.log('Populated queue, four tabs, five widths, notice placement and keyboard refresh verified.');
	} catch (error) {
		console.error('Browser workflow failed:', error);
		throw error;
	} finally {
		try { if (qa) await qa.finish(failed); } finally { await browser?.close(); unlinkSync(fixture); }
	}
}

main().catch(error => {
	console.error(error);
	process.exitCode = 1;
});
