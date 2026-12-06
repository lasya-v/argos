import { spawn } from 'node:child_process';
import path from 'node:path';

const root = process.cwd();
const isWin = process.platform === 'win32';

function spawnNpmScript(subdir, scriptName) {
  const cwd = path.join(root, subdir);
  if (isWin) {
    const comspec = process.env.ComSpec || 'cmd.exe';
    return spawn(comspec, ['/d', '/c', 'npm', 'run', scriptName], {
      cwd,
      stdio: ['ignore', 'inherit', 'inherit'],
      windowsHide: false
    });
  }
  return spawn('npm', ['run', scriptName], {
    cwd,
    stdio: ['ignore', 'inherit', 'inherit']
  });
}

const procs = [spawnNpmScript('backend', 'dev'), spawnNpmScript('frontend', 'dev')];

function terminateProc(proc) {
  if (!proc || proc.killed || proc.pid === undefined) return;
  if (isWin) {
    spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], {
      stdio: 'ignore'
    });
  } else {
    proc.kill('SIGTERM');
  }
}

function shutdown() {
  for (const proc of procs) {
    terminateProc(proc);
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

for (const proc of procs) {
  proc.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown();
    }
  });
}
