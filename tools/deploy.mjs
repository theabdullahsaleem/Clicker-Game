// Publishes the committed game/ folder to the gh-pages branch: npm run deploy
import { execFileSync } from 'node:child_process';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const commit = git('commit-tree', git('rev-parse', 'HEAD:game'), '-m', `Deploy ${git('rev-parse', '--short', 'HEAD')}`);
// gh-pages only ever holds generated output, so it is replaced each time.
execFileSync('git', ['push', '--force', 'origin', `${commit}:refs/heads/gh-pages`], { stdio: 'inherit' });
