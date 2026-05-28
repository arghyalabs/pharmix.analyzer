import { test, expect } from '@playwright/test';
import * as path from 'path';

// Absolute output directory for visual screenshots in your conversation artifacts
const ARTIFACT_DIR = 'C:/Users/arghy/.gemini/antigravity/brain/199aa953-269d-4b55-9b8e-a1a278e0a587';

test.describe('Pharmix.Analyzer Clinical Discovery Wizard Sweep (5 E2E Tests)', () => {

  // ── TEST 1: Oncology (Strong Evidence) ──────────────────────────────────
  test('Test 1 - Oncology: Rapamycin + Glioblastoma Multiforme', async ({ page }) => {
    test.setTimeout(90000);
    console.log('Running Test 1 - Rapamycin + Glioblastoma Multiforme...');
    await page.goto('/dashboard');
    await page.waitForTimeout(2000);

    // 1. Launch Wizard
    await page.locator('button:has-text("Start New Project")').first().click();
    await page.waitForSelector('text=Discovery Project Wizard', { state: 'visible', timeout: 10000 });

    // 2. Input Parameters
    await page.locator('[placeholder="e.g. Metformin repurposing in CRC"]').first().fill('Oncology Test: Rapamycin in GBM');
    await page.locator('[placeholder="e.g. Colorectal Cancer"]').first().fill('Glioblastoma Multiforme');
    await page.locator('[placeholder="e.g. Metformin"]').first().fill('Rapamycin');
    await page.locator('[placeholder="e.g. PRKAA1, AMPK"]').first().fill('MTOR');
    await page.locator('[placeholder="e.g. AMPK signaling pathway"]').first().fill('mTOR signaling pathway');
    await page.locator('textarea').first().fill('Evaluate Rapamycin targeted MTOR pathway inhibition efficacy in glioblastoma.');

    // Capture Phase 1 parameter config screenshot
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test1_wizard_phase1.png') });
    console.log('Test 1 Phase 1 parameters configured. Screenshot captured.');

    // Proceed to Step 2
    await page.locator('button:has-text("Next")').first().click();
    
    // Wait for auto-discovery matrix header to be visible (up to 15s)
    await page.waitForSelector('text=Auto-Discovery suggestion matrix', { state: 'visible', timeout: 20000 });
    await page.waitForTimeout(1000);

    // Capture Phase 2 suggestion matrix screenshot
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test1_wizard_phase2.png') });
    console.log('Test 1 Phase 2 suggestions fetched. Screenshot captured.');

    // 3. Assert Expected Targets and Pathways are present in suggestions
    const bodyText = await page.locator('body').innerText();
    const expectedTargets = ['MTOR', 'FKBP1A', 'AKT1', 'EGFR', 'PTEN', 'HIF1A', 'VEGFA'];
    const expectedPathways = ['mTOR signaling pathway', 'PI3K-Akt signaling cascade', 'HIF-1 signaling pathway', 'Angiogenesis pathways', 'Cell cycle signaling'];

    console.log('Verifying targets for Test 1...');
    for (const target of expectedTargets) {
      expect(bodyText.toUpperCase()).toContain(target.toUpperCase());
    }

    console.log('Verifying pathways for Test 1...');
    for (const pathway of expectedPathways) {
      expect(bodyText.toUpperCase()).toContain(pathway.toUpperCase());
    }

    // Proceed to Step 3
    await page.locator('button:has-text("Next")').first().click();
    await page.waitForSelector('text=Choose your primary investigative pipeline', { state: 'visible', timeout: 10000 });

    // Select Multi-Modal Discovery Suite
    await page.locator('text=Multi-Modal Discovery Suite').first().click();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test1_wizard_phase3.png') });

    // Launch Project Workspace
    await page.locator('button:has-text("Launch Pipeline")').first().click();
    await page.waitForURL('**/project/**', { timeout: 20000 });
    await page.waitForTimeout(3000); // let visual graph simulation mount

    // Capture Workspace Stage A loaded page
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test1_workspace_stageA.png') });
    console.log('Test 1 successfully launched into unified Workspace stage. Screenshot captured.');
  });

  // ── TEST 2: Immunology (Strong Clinical Evidence) ──────────────────────
  test('Test 2 - Immunology: Baricitinib + Rheumatoid Arthritis', async ({ page }) => {
    test.setTimeout(90000);
    console.log('Running Test 2 - Baricitinib + Rheumatoid Arthritis...');
    await page.goto('/dashboard');
    await page.waitForTimeout(2000);

    // 1. Launch Wizard
    await page.locator('button:has-text("Start New Project")').first().click();
    await page.waitForSelector('text=Discovery Project Wizard', { state: 'visible', timeout: 10000 });

    // 2. Input Parameters
    await page.locator('[placeholder="e.g. Metformin repurposing in CRC"]').first().fill('Immunology Test: Baricitinib in RA');
    await page.locator('[placeholder="e.g. Colorectal Cancer"]').first().fill('Rheumatoid Arthritis');
    await page.locator('[placeholder="e.g. Metformin"]').first().fill('Baricitinib');
    await page.locator('[placeholder="e.g. PRKAA1, AMPK"]').first().fill('JAK1');
    await page.locator('[placeholder="e.g. AMPK signaling pathway"]').first().fill('JAK-STAT signaling pathway');
    await page.locator('textarea').first().fill('Examine Baricitinib JAK1/JAK2 inhibition mechanisms in rheumatoid arthritis.');

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test2_wizard_phase1.png') });

    // Proceed to Step 2
    await page.locator('button:has-text("Next")').first().click();
    await page.waitForSelector('text=Auto-Discovery suggestion matrix', { state: 'visible', timeout: 20000 });
    await page.waitForTimeout(1000);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test2_wizard_phase2.png') });

    // 3. Assert Expected Targets and Pathways
    const bodyText = await page.locator('body').innerText();
    const expectedTargets = ['JAK1', 'JAK2', 'STAT3', 'STAT1', 'IL6', 'TYK2'];
    const expectedPathways = ['JAK-STAT signaling pathway', 'Cytokine signaling', 'Interleukin signaling', 'TNF signaling'];

    console.log('Verifying targets for Test 2...');
    for (const target of expectedTargets) {
      expect(bodyText.toUpperCase()).toContain(target.toUpperCase());
    }

    console.log('Verifying pathways for Test 2...');
    for (const pathway of expectedPathways) {
      expect(bodyText.toUpperCase()).toContain(pathway.toUpperCase());
    }

    // Proceed to Step 3
    await page.locator('button:has-text("Next")').first().click();
    await page.waitForSelector('text=Choose your primary investigative pipeline', { state: 'visible', timeout: 10000 });

    // Select Repurposing Engine mode
    await page.locator('text=Drug Repurposing Engine').first().click();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test2_wizard_phase3.png') });

    // Launch Project Workspace
    await page.locator('button:has-text("Launch Pipeline")').first().click();
    await page.waitForURL('**/project/**', { timeout: 20000 });
    await page.waitForTimeout(3000);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test2_workspace_stageA.png') });
    console.log('Test 2 successfully launched. Screenshot captured.');
  });

  // ── TEST 3: Metabolic Disease ──────────────────────────────────────────
  test('Test 3 - Metabolic: Metformin + Type 2 Diabetes Mellitus', async ({ page }) => {
    test.setTimeout(90000);
    console.log('Running Test 3 - Metformin + Type 2 Diabetes Mellitus...');
    await page.goto('/dashboard');
    await page.waitForTimeout(2000);

    // 1. Launch Wizard
    await page.locator('button:has-text("Start New Project")').first().click();
    await page.waitForSelector('text=Discovery Project Wizard', { state: 'visible', timeout: 10000 });

    // 2. Input Parameters
    await page.locator('[placeholder="e.g. Metformin repurposing in CRC"]').first().fill('Metabolic Test: Metformin in T2D');
    await page.locator('[placeholder="e.g. Colorectal Cancer"]').first().fill('Type 2 Diabetes Mellitus');
    await page.locator('[placeholder="e.g. Metformin"]').first().fill('Metformin');
    await page.locator('[placeholder="e.g. PRKAA1, AMPK"]').first().fill('AMPK (PRKAA1)');
    await page.locator('[placeholder="e.g. AMPK signaling pathway"]').first().fill('AMPK signaling pathway');
    await page.locator('textarea').first().fill('Trace Metformin AMPK complex regulatory channels in liver metabolism.');

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test3_wizard_phase1.png') });

    // Proceed to Step 2
    await page.locator('button:has-text("Next")').first().click();
    await page.waitForSelector('text=Auto-Discovery suggestion matrix', { state: 'visible', timeout: 20000 });
    await page.waitForTimeout(1000);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test3_wizard_phase2.png') });

    // 3. Assert Expected Targets and Pathways
    const bodyText = await page.locator('body').innerText();
    const expectedTargets = ['AMPK (PRKAA1)', 'mTOR (MTOR)', 'SLC22A1', 'AKT1', 'PPARGC1A'];
    const expectedPathways = ['AMPK signaling pathway', 'Insulin signaling pathway', 'Glucose metabolism', 'mTOR signaling pathway'];

    console.log('Verifying targets for Test 3...');
    for (const target of expectedTargets) {
      // strip parens to check base identifier cleanly
      const cleanTarget = target.split(' ')[0];
      expect(bodyText.toUpperCase()).toContain(cleanTarget.toUpperCase());
    }

    console.log('Verifying pathways for Test 3...');
    for (const pathway of expectedPathways) {
      expect(bodyText.toUpperCase()).toContain(pathway.toUpperCase());
    }

    // Proceed to Step 3
    await page.locator('button:has-text("Next")').first().click();
    await page.waitForSelector('text=Choose your primary investigative pipeline', { state: 'visible', timeout: 10000 });

    // Select Balanced mode
    await page.locator('text=Multi-Modal Discovery Suite').first().click();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test3_wizard_phase3.png') });

    // Launch Project Workspace
    await page.locator('button:has-text("Launch Pipeline")').first().click();
    await page.waitForURL('**/project/**', { timeout: 20000 });
    await page.waitForTimeout(3000);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test3_workspace_stageA.png') });
    console.log('Test 3 successfully launched. Screenshot captured.');
  });

  // ── TEST 4: Drug Repurposing (Cancer) ───────────────────────────────────
  test('Test 4 - Repurposing: Metformin + Colorectal Cancer', async ({ page }) => {
    test.setTimeout(90000);
    console.log('Running Test 4 - Metformin + Colorectal Cancer...');
    await page.goto('/dashboard');
    await page.waitForTimeout(2000);

    // 1. Launch Wizard
    await page.locator('button:has-text("Start New Project")').first().click();
    await page.waitForSelector('text=Discovery Project Wizard', { state: 'visible', timeout: 10000 });

    // 2. Input Parameters
    await page.locator('[placeholder="e.g. Metformin repurposing in CRC"]').first().fill('Repurposing Test: Metformin in CRC');
    await page.locator('[placeholder="e.g. Colorectal Cancer"]').first().fill('Colorectal Cancer');
    await page.locator('[placeholder="e.g. Metformin"]').first().fill('Metformin');
    await page.locator('[placeholder="e.g. PRKAA1, AMPK"]').first().fill('AMPK (PRKAA1)');
    await page.locator('[placeholder="e.g. AMPK signaling pathway"]').first().fill('AMPK signaling pathway');
    await page.locator('textarea').first().fill('Investigate AMPK-mediated therapeutic repression of colorectal tumor cells.');

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test4_wizard_phase1.png') });

    // Proceed to Step 2
    await page.locator('button:has-text("Next")').first().click();
    await page.waitForSelector('text=Auto-Discovery suggestion matrix', { state: 'visible', timeout: 20000 });
    await page.waitForTimeout(1000);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test4_wizard_phase2.png') });

    // 3. Assert Expected Targets and Pathways
    const bodyText = await page.locator('body').innerText();
    const expectedTargets = ['AMPK (PRKAA1)', 'mTOR (MTOR)', 'AKT1', 'TP53', 'HIF1A'];
    const expectedPathways = ['AMPK signaling pathway', 'mTOR signaling pathway', 'PI3K-Akt signaling cascade', 'Hypoxia signaling', 'Cell proliferation pathways'];

    console.log('Verifying targets for Test 4...');
    for (const target of expectedTargets) {
      const cleanTarget = target.split(' ')[0];
      expect(bodyText.toUpperCase()).toContain(cleanTarget.toUpperCase());
    }

    console.log('Verifying pathways for Test 4...');
    for (const pathway of expectedPathways) {
      // Allow slight synonyms matches or exact name checks
      const cleanPath = pathway.replace('cascade', '').replace('pathways', '').replace('pathway', '').trim();
      expect(bodyText.toUpperCase()).toContain(cleanPath.toUpperCase());
    }

    // Proceed to Step 3
    await page.locator('button:has-text("Next")').first().click();
    await page.waitForSelector('text=Choose your primary investigative pipeline', { state: 'visible', timeout: 10000 });

    // Select Repurposing Mode
    await page.locator('text=Drug Repurposing Engine').first().click();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test4_wizard_phase3.png') });

    // Launch Project Workspace
    await page.locator('button:has-text("Launch Pipeline")').first().click();
    await page.waitForURL('**/project/**', { timeout: 20000 });
    await page.waitForTimeout(3000);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test4_workspace_stageA.png') });
    console.log('Test 4 successfully launched. Screenshot captured.');
  });

  // ── TEST 5: Neurology ───────────────────────────────────────────────────
  test('Test 5 - Neurology: Levodopa + Parkinson Disease', async ({ page }) => {
    test.setTimeout(90000);
    console.log('Running Test 5 - Levodopa + Parkinson Disease...');
    await page.goto('/dashboard');
    await page.waitForTimeout(2000);

    // 1. Launch Wizard
    await page.locator('button:has-text("Start New Project")').first().click();
    await page.waitForSelector('text=Discovery Project Wizard', { state: 'visible', timeout: 10000 });

    // 2. Input Parameters
    await page.locator('[placeholder="e.g. Metformin repurposing in CRC"]').first().fill('Neurology Test: Levodopa in PD');
    await page.locator('[placeholder="e.g. Colorectal Cancer"]').first().fill('Parkinson Disease');
    await page.locator('[placeholder="e.g. Metformin"]').first().fill('Levodopa');
    await page.locator('[placeholder="e.g. PRKAA1, AMPK"]').first().fill('DRD2');
    await page.locator('[placeholder="e.g. AMPK signaling pathway"]').first().fill('Dopaminergic synapse');
    await page.locator('textarea').first().fill('Evaluate exogenous Levodopa metabolic transduction to restore dopamine in PD.');

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test5_wizard_phase1.png') });

    // Proceed to Step 2
    await page.locator('button:has-text("Next")').first().click();
    await page.waitForSelector('text=Auto-Discovery suggestion matrix', { state: 'visible', timeout: 20000 });
    await page.waitForTimeout(1000);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test5_wizard_phase2.png') });

    // 3. Assert Expected Targets and Pathways
    const bodyText = await page.locator('body').innerText();
    const expectedTargets = ['DRD2', 'DDC', 'SLC6A3', 'MAOB', 'COMT'];
    const expectedPathways = ['Dopaminergic synapse', 'Neurotransmitter signaling', 'Parkinson disease pathway'];

    console.log('Verifying targets for Test 5...');
    for (const target of expectedTargets) {
      expect(bodyText.toUpperCase()).toContain(target.toUpperCase());
    }

    console.log('Verifying pathways for Test 5...');
    for (const pathway of expectedPathways) {
      expect(bodyText.toUpperCase()).toContain(pathway.toUpperCase());
    }

    // Proceed to Step 3
    await page.locator('button:has-text("Next")').first().click();
    await page.waitForSelector('text=Choose your primary investigative pipeline', { state: 'visible', timeout: 10000 });

    // Select Multi-Modal
    await page.locator('text=Multi-Modal Discovery Suite').first().click();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test5_wizard_phase3.png') });

    // Launch Project Workspace
    await page.locator('button:has-text("Launch Pipeline")').first().click();
    await page.waitForURL('**/project/**', { timeout: 20000 });
    await page.waitForTimeout(3000);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test5_workspace_stageA.png') });
    console.log('Test 5 successfully launched. Screenshot captured.');
  });

});
