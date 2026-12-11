# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests\regression\specificRecordPreview.csr.spec.ts >> Listing Preview >> Specific Items Listing Preview
- Location: tests\regression\specificRecordPreview.csr.spec.ts:345:7

# Error details

```
Test timeout of 60000ms exceeded.
```

```
Error: page.waitForURL: Test timeout of 60000ms exceeded.
=========================== logs ===========================
waiting for navigation to "**/v2/items**" until "load"
============================================================
```

# Test source

```ts
  289 |       await this.quoteAnalysis.click();
  290 |     });
  291 | 
  292 |     await step("Clicking Print Button", async () => {
  293 |       await expect(this.printButton).toBeVisible();
  294 |       await this.printButton.click();
  295 |     });
  296 |   }
  297 | 
  298 |   // Sales Analysis Option Model Flow
  299 |   async openSalesAnalysis() {
  300 |     await step("Click Sales Analysis", async () => {
  301 |       await expect(this.salesAnalysis).toBeVisible();
  302 |       await this.salesAnalysis.click();
  303 |     });
  304 | 
  305 |     await step("Clicking Print Button", async () => {
  306 |       await expect(this.printButton).toBeVisible();
  307 |       await this.printButton.click();
  308 |     });
  309 |   }
  310 | 
  311 |   // Method to Verify Print Preview H1 Title
  312 |   async verifyPrintPreviewTitle(page: Page = this.page): Promise<void> {
  313 |     await step("Verify Print Preview title", async () => {
  314 |       await expect(page).toHaveURL(/printpreview/);
  315 |       await expect(page).toHaveTitle(/Print Preview/i);
  316 |     });
  317 |   }
  318 | 
  319 |   // Verify Text PDF
  320 |   async verifyTextInPdf(expectedText: string,page: Page = this.page,preCapturedResponse?: PlaywrightResponse): Promise<PlaywrightResponse> {
  321 |     await expect(page).toHaveURL(/printpreview/);
  322 |     const response = preCapturedResponse
  323 |       ? preCapturedResponse
  324 |       : await page.waitForResponse(
  325 |           (res) =>
  326 |             res.url().includes("/reports/postreport/") &&
  327 |             res.status() === 200 &&
  328 |             res.headers()["content-type"]?.includes("application/pdf"),
  329 |         );
  330 |     await step(`Verify "${expectedText}" is present in PDF`, async () => {
  331 |       const pdfBuffer = await response.body();
  332 |       const pdfData = await pdfParse(pdfBuffer);
  333 |       const normalizedPdfText = pdfData.text.replace(/\s+/g, "");
  334 |       const normalizedExpectedText = expectedText.replace(/\s+/g, "");
  335 |       expect(normalizedPdfText,`Expected "${expectedText}" to be present in PDF`).toContain(normalizedExpectedText);
  336 |     });
  337 |     return response;
  338 |   }
  339 | 
  340 |   // PDF Verification Method
  341 |   async verifyPdfLoadedAndNoError(reportName: string | string[], errorText?: string, page: Page = this.page, preCapturedResponse?: PlaywrightResponse) {
  342 |     await expect(page).toHaveURL(/printpreview/);
  343 |     const reportNames = Array.isArray(reportName) ? reportName : [reportName];
  344 |     const response = preCapturedResponse
  345 |       ? preCapturedResponse
  346 |       : await page.waitForResponse(
  347 |           (res) =>
  348 |             reportNames.some((name) =>
  349 |               res.url().includes(`/reports/postreport/${name}/pdf`),
  350 |             ) &&
  351 |             res.status() === 200 &&
  352 |             res.headers()["content-type"]?.includes("application/pdf"),
  353 |         );
  354 |     await step(`Verify PDF "${reportNames.join(" or ")}" loaded successfully`, async () => {
  355 |         expect(response.ok()).toBeTruthy();
  356 |     });
  357 |     // NEW: always attach the PDF text, whether the later check passes or fails
  358 |     await step("PDF content", async () => {
  359 |       const pdfBuffer = await response.body();
  360 |       let content: string;
  361 |       try {
  362 |         content = (await pdfParse(pdfBuffer)).text.trim() || "(PDF has no extractable text)";
  363 |       } catch (e) {
  364 |         content = `Could not read PDF text: ${String(e)}`;
  365 |       }
  366 |       await attachment(`${reportNames.join("_")} - PDF content`, content, ContentType.TEXT);
  367 |     });
  368 |     if (errorText) {
  369 |       await step(`Verify "${errorText}" is not in PDF`, async () => {
  370 |         const pdfBuffer = await response.body();
  371 |         const isPdfValid =
  372 |           pdfBuffer[0] === 0x25 &&
  373 |           pdfBuffer[1] === 0x50 &&
  374 |           pdfBuffer[2] === 0x44 &&
  375 |           pdfBuffer[3] === 0x46;
  376 |         expect(isPdfValid, "Response is not a valid PDF").toBeTruthy();
  377 |         const pdfData = await pdfParse(pdfBuffer);
  378 |         const normalizedPdfText = pdfData.text.replace(/\s+/g, " ");
  379 |         const normalizedErrorText = errorText.replace(/\s+/g, " ");
  380 |         expect.soft(normalizedPdfText,`Error found in PDF: "${errorText}" should NOT be present`).not.toContain(normalizedErrorText);
  381 |       });
  382 |     }
  383 |     return response;
  384 |   }
  385 | 
  386 |   // Select First Row from Table
  387 |   async openFirstRecordFromTable(route: string, excludeInvPrefix?: string, clickEdit: boolean = false): Promise<void> {
  388 |     await step(`Open first record from table on route: ${route}${excludeInvPrefix ? ` (skip Inv No starting with ${excludeInvPrefix})` : ""}${clickEdit ? " (via Edit button)" : ""}`, async () => {
> 389 |       await this.page.waitForURL(`**${route}**`);
      |                       ^ Error: page.waitForURL: Test timeout of 60000ms exceeded.
  390 |       const table = this.page.getByRole("table").first();
  391 |       let rows = table.getByRole("row").filter({ has: this.page.locator("td") });
  392 |       if (excludeInvPrefix) {
  393 |         rows = rows.filter({
  394 |           hasNot: this.page.locator("td:first-child a", {
  395 |             hasText: new RegExp(`^\\s*${excludeInvPrefix}`, "i"),
  396 |           }),
  397 |         });
  398 |       }
  399 |       const firstDataRow = rows.first();
  400 |       await expect(firstDataRow,excludeInvPrefix ? `No row found without Inv No prefix "${excludeInvPrefix}"` : undefined).toBeVisible();
  401 |       let link: Locator;
  402 |       if (clickEdit) {
  403 |         // Edit (pencil) button in the row
  404 |         link = firstDataRow.locator("a:has(i.mdi-lead-pencil)").first();
  405 |       } else {
  406 |         const firstHrefLink = firstDataRow.locator("a[href]").first();
  407 |         const hasVisibleHref = await firstHrefLink.isVisible().catch(() => false);
  408 |         link = hasVisibleHref ? firstHrefLink : firstDataRow.locator("a").first();
  409 |       }
  410 |       await expect(link).toBeVisible();
  411 |       const urlBeforeClick = this.page.url();
  412 |       await link.click();
  413 |       await this.page.waitForURL((url) => url.toString() !== urlBeforeClick, {waitUntil: "domcontentloaded"});
  414 |       await Promise.race([
  415 |         this.page.locator('div[name="headerMoreButtons"]').waitFor({ state: "visible" }),
  416 |         this.page.locator("a.button.is-primary.is-outlined.is-inverted").waitFor({ state: "visible" }),
  417 |         this.page.locator("button.button.is-primary").first().waitFor({ state: "visible" }),
  418 |       ]);
  419 |     });
  420 |   }
  421 | 
  422 |   // Specific Preview OK Modal 
  423 |   async clickOkButton(opensNewTab: boolean = false): Promise<Page | undefined> {
  424 |     let newTab: Page | undefined;
  425 |     await step("Click Ok button", async () => {
  426 |       if (opensNewTab) {
  427 |         // Case 2: New tab
  428 |         const [tab] = await Promise.all([
  429 |           this.page.context().waitForEvent("page"),
  430 |           this.okButton.click(),
  431 |         ]);
  432 |         await tab.waitForLoadState("domcontentloaded");
  433 |         await expect(tab).toHaveURL(/printpreview/);
  434 |         newTab = tab;
  435 |       } else {
  436 |         // Case 1: Same tab
  437 |         await this.okButton.click();
  438 |       }
  439 |     });
  440 |     return newTab;
  441 |   }
  442 | 
  443 |   // Check First Row Checkbox [Receipt Entry]
  444 |   async checkFirstRowCheckbox(printButtonText: string = "Print Statement"): Promise<{ newTab: Page; response: PlaywrightResponse }> {
  445 |     let newTab!: Page;
  446 |     let response!: PlaywrightResponse;
  447 |     await step(`Check checkbox and open ${printButtonText}`, async () => {
  448 |       const table = this.page.getByRole("table").first();
  449 |       const firstDataRow = table.getByRole("row").filter({ has: this.page.locator("td") }).first();
  450 |       await expect(firstDataRow).toBeVisible();
  451 |       const checkbox = firstDataRow.locator('input[type="checkbox"]').first();
  452 |       // Row may already be checked (and disabled) by default - only tick it if needed
  453 |       if (!(await checkbox.isChecked())) {
  454 |         await checkbox.check();
  455 |       }
  456 |       await expect(checkbox).toBeChecked();
  457 |       const printButton = this.page.locator("button.button.is-primary", {hasText: printButtonText});
  458 |       // Listen on the context BEFORE clicking: the new tab requests the PDF while it loads,
  459 |       // so a listener registered after the tab opens can miss the response.
  460 |       const pdfResponsePromise = this.page.context().waitForEvent("response", {
  461 |         predicate: (res) =>
  462 |           /\/reports\/postreport\/[^/]+\/pdf/.test(res.url()) &&
  463 |           res.status() === 200 &&
  464 |           (res.headers()["content-type"] ?? "").includes("application/pdf"),
  465 |       });
  466 |       const [tab] = await Promise.all([this.page.context().waitForEvent("page"),printButton.click()]);
  467 |       await tab.waitForLoadState("domcontentloaded");
  468 |       await expect(tab).toHaveURL(/\/v2\/printpreview\//);
  469 |       newTab = tab;
  470 |       response = await pdfResponsePromise;
  471 |     });
  472 |     return { newTab, response };
  473 |   }
  474 | 
  475 |   // UnCheck First Row Checkbox [Receipt Entry]
  476 |   async uncheckFirstRowCheckbox(): Promise<void> {
  477 |     await step("Uncheck the first row checkbox", async () => {
  478 |       const table = this.page.getByRole("table").first();
  479 |       const firstDataRow = table.getByRole("row").filter({ has: this.page.locator("td") }).first();
  480 |       await expect(firstDataRow).toBeVisible();
  481 |       const checkbox = firstDataRow.locator('input[type="checkbox"]').first();
  482 |       await expect(checkbox).toBeVisible();
  483 |       // A disabled checkbox can't be unchecked by a user either - skip it instead of hanging
  484 |       if (await checkbox.isDisabled()) {
  485 |         return;
  486 |       }
  487 |       await checkbox.uncheck();
  488 |       await expect(checkbox).not.toBeChecked();
  489 |     });
```