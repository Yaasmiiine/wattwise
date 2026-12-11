// Lance le backend (port 4000) et le frontend (port 5173) en parallèle.
import { spawn } from 'node:child_process';

const procs = [
  { name: 'backend ', color: '\x1b[36m', args: ['run', 'dev', '--prefix', 'backend'] },
  { name: 'frontend', color: '\x1b[35m', args: ['run', 'dev', '--prefix', 'frontend'] },
].map(({ name, color, args }) => {
  const child = spawn('npm', args, { shell: true, env: process.env });
  const prefix = `${color}[${name}]\x1b[0m `;
  const pipe = (stream, out) =>
    stream.on('data', (buf) => buf.toString().split(/\r?\n/).filter(Boolean).forEach((l) => out.write(prefix + l + '\n')));
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => console.log(`${prefix}arrêté (code ${code})`));
  return child;
});

const stop = () => {
  procs.forEach((p) => p.kill());
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
