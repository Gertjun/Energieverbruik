import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config.js';
export default defineConfig({
  ...base, testDir:'./tests/benchmarks', fullyParallel:false, workers:1,
  retries:0, timeout:180000,
  reporter:[['list'],['html',{open:'never',outputFolder:'playwright-report-performance'}]],
  use:{...base.use,serviceWorkers:'block'},
  projects:[{name:'desktop',use:{...devices['Desktop Chrome']}},{name:'telefoon',use:{...devices['iPhone 13'],defaultBrowserType:'webkit'}}]
});
