// Review pictures: powershell -ExecutionPolicy Bypass -File tools/test.ps1 -c tools/preview.config.js → review/*.png
// (not part of the suite)
const path = require('path');
const base = require('../playwright.config.js');

module.exports = {
  ...base,
  testDir: __dirname,
  testMatch: /preview\.spec\.js/,
  fullyParallel: false,
  workers: 1,
  webServer: { ...base.webServer, cwd: path.resolve(__dirname, '..') },
};
