const fs = require('fs');
const { execSync } = require('child_process');

try {
  const result = execSync('git log -1 --stat', { encoding: 'utf8' });
  console.log(result);
} catch (e) {
  console.log("No git repo or git not found:", e.message);
}
