import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const root = fileURLToPath(new URL('../', import.meta.url));
const project = join(root, 'android');
const apk = join(project, 'app/build/outputs/apk/debug/app-debug.apk');
const output = join(root, 'dist/android/BuktiKerja.apk');
const windows = process.platform === 'win32';

function copyApk() {
  mkdirSync(join(root, 'dist/android'), { recursive: true });
  copyFileSync(apk, output);
  console.log('APK tersedia di dist/android/BuktiKerja.apk');
}

if (process.argv[2] === 'copy') {
  if (!process.env.BUKTIKERJA_BUILDING_APK && existsSync(apk)) copyApk();
} else {
  const env = { ...process.env, BUKTIKERJA_BUILDING_APK: '1' };
  const defaultSdk = process.platform === 'darwin' ? join(homedir(), 'Library/Android/sdk')
    : windows ? join(env.LOCALAPPDATA || homedir(), 'Android/Sdk')
      : join(homedir(), 'Android/Sdk');
  if (!env.ANDROID_HOME && !env.ANDROID_SDK_ROOT && existsSync(defaultSdk)) env.ANDROID_HOME = defaultSdk;
  if (env.JAVA_HOME) env.PATH = [join(env.JAVA_HOME, 'bin'), env.PATH].filter(Boolean).join(delimiter);

  function run(command, args, cwd = root) {
    const result = spawnSync(command, args, { cwd, env, stdio: 'inherit', shell: windows && command.endsWith('.cmd') });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status || 1);
  }

  run(windows ? 'npm.cmd' : 'npm', ['run', 'build']);
  run(process.execPath, [join(root, 'node_modules/@capacitor/cli/bin/capacitor'), 'sync', 'android']);
  if (windows) run('cmd.exe', ['/d', '/c', 'gradlew.bat', ':app:assembleDebug', ...process.argv.slice(2)], project);
  else run(resolve(project, 'gradlew'), [':app:assembleDebug', ...process.argv.slice(2)], project);
  copyApk();
}
