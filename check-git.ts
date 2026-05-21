import { execSync } from 'child_process';
try {
  console.log(execSync('git log -n 5 --stat', { encoding: 'utf8' }));
} catch (e) {
  console.log("No git repo or git not found:");
}
