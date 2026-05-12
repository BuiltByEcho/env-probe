'use strict';

const { execSync } = require('child_process');
const os = require('os');
const fs = require('fs');
const path = require('path');

/**
 * Probe the execution environment and return structured results.
 */
function probe(opts = {}) {
  const result = {
    timestamp: new Date().toISOString(),
    system: probeSystem(),
    runtimes: probeRuntimes(),
    packageManagers: probePackageManagers(),
    cloudCLIs: probeCloudCLIs(),
    containers: probeContainers(),
    git: probeGit(),
    project: opts.path ? probeProject(opts.path) : null,
  };
  return result;
}

function safeExec(cmd, timeout = 5000) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  } catch {
    return null;
  }
}

// ── System ──────────────────────────────────────────────────────────

function probeSystem() {
  return {
    platform: os.platform(),
    arch: os.arch(),
    release: os.release(),
    hostname: os.hostname(),
    username: safeExec('whoami') || os.userInfo().username,
    shell: process.env.SHELL || process.env.ComSpec || null,
    cpuCores: os.cpus().length,
    cpuModel: os.cpus()[0]?.model || null,
    memoryGB: +(os.totalmem() / 1073741824).toFixed(1),
    uptime: formatUptime(os.uptime()),
  };
}

function formatUptime(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

// ── Runtimes ────────────────────────────────────────────────────────

function probeRuntimes() {
  return {
    node: probeRuntime('node', ['--version']),
    npm: probeRuntime('npm', ['--version']),
    npx: probeRuntime('npx', ['--version']),
    deno: probeRuntime('deno', ['--version']),
    bun: probeRuntime('bun', ['--version']),
    python: probeRuntime('python3', ['--version']) || probeRuntime('python', ['--version']),
    pip: probeRuntime('pip3', ['--version']) || probeRuntime('pip', ['--version']),
    ruby: probeRuntime('ruby', ['--version']),
    go: probeRuntime('go', ['version']),
    rust: probeRuntime('rustc', ['--version']),
    java: probeJava(),
  };
}

function probeRuntime(cmd, args) {
  const full = safeExec(`${cmd} ${args.join(' ')}`);
  if (full === null) return null;
  // Extract version number from output
  const versionMatch = full.match(/(\d+\.\d+[\d.]*)/);
  return { version: versionMatch ? versionMatch[1] : full, raw: full.split('\n')[0] };
}

function probeJava() {
  const raw = safeExec('java -version 2>&1');
  if (!raw) return null;
  const match = raw.match(/"(\d+\.\d+[\d.]*)"/) || raw.match(/(\d+\.\d+[\d.]*)/);
  return { version: match ? match[1] : 'unknown', raw: raw.split('\n')[0] };
}

// ── Package Managers ────────────────────────────────────────────────

function probePackageManagers() {
  return {
    homebrew: probeRuntime('brew', ['--version']),
    yarn: probeRuntime('yarn', ['--version']),
    pnpm: probeRuntime('pnpm', ['--version']),
    cargo: probeRuntime('cargo', ['--version']),
    gem: probeRuntime('gem', ['--version']),
    pipx: probeRuntime('pipx', ['--version']),
  };
}

// ── Cloud CLIs ──────────────────────────────────────────────────────

function probeCloudCLIs() {
  return {
    aws: probeRuntime('aws', ['--version']),
    gcloud: probeRuntime('gcloud', ['--version']),
    azure: probeRuntime('az', ['--version']),
    vercel: probeRuntime('vercel', ['--version']),
    netlify: probeRuntime('netlify', ['--version']),
    fly: probeRuntime('fly', ['version']),
    docker: probeRuntime('docker', ['--version']),
    kubectl: probeRuntime('kubectl', ['version', '--client', '--short']) || probeRuntime('kubectl', ['version', '--client']),
    gh: probeRuntime('gh', ['--version']),
    supabase: probeRuntime('supabase', ['--version']),
  };
}

// ── Containers ──────────────────────────────────────────────────────

function probeContainers() {
  const inDocker = fs.existsSync('/.dockerenv') || fs.existsSync('/run/.containerenv');
  const inWSL = fs.existsSync('/proc/version') &&
    (safeExec('grep -qi microsoft /proc/version 2>/dev/null && echo yes') === 'yes');
  return {
    inDocker: inDocker || false,
    inWSL: inWSL || false,
    inCI: !!(process.env.CI),
    ciName: process.env.CI || process.env.GITHUB_ACTIONS && 'GitHub Actions' || process.env.GITLAB_CI && 'GitLab CI' || null,
  };
}

// ── Git ──────────────────────────────────────────────────────────────

function probeGit() {
  const version = probeRuntime('git', ['--version']);
  if (!version) return null;
  return { ...version };
}

// ── Project ──────────────────────────────────────────────────────────

function probeProject(dir) {
  const result = { root: dir, type: null, packageManager: null };

  if (fs.existsSync(path.join(dir, 'package.json'))) {
    result.type = 'node';
    if (fs.existsSync(path.join(dir, 'pnpm-lock.yaml'))) result.packageManager = 'pnpm';
    else if (fs.existsSync(path.join(dir, 'yarn.lock'))) result.packageManager = 'yarn';
    else if (fs.existsSync(path.join(dir, 'bun.lockb') )) result.packageManager = 'bun';
    else result.packageManager = 'npm';
  } else if (fs.existsSync(path.join(dir, 'Cargo.toml'))) {
    result.type = 'rust';
  } else if (fs.existsSync(path.join(dir, 'go.mod'))) {
    result.type = 'go';
  } else if (fs.existsSync(path.join(dir, 'requirements.txt')) || fs.existsSync(path.join(dir, 'pyproject.toml'))) {
    result.type = 'python';
  } else if (fs.existsSync(path.join(dir, 'Gemfile'))) {
    result.type = 'ruby';
  }

  return result;
}

// ── Formatters ──────────────────────────────────────────────────────

function toMarkdown(data) {
  const lines = [];
  lines.push('# Environment Probe');
  lines.push('');
  lines.push(`**Scanned:** ${data.timestamp}`);
  lines.push('');

  // System
  const s = data.system;
  lines.push('## System');
  lines.push('');
  lines.push(`- **Platform:** ${s.platform} ${s.arch} (${s.release})`);
  lines.push(`- **Host:** ${s.hostname}`);
  lines.push(`- **User:** ${s.username}`);
  lines.push(`- **Shell:** ${s.shell || 'unknown'}`);
  lines.push(`- **CPU:** ${s.cpuModel} (${s.cpuCores} cores)`);
  lines.push(`- **Memory:** ${s.memoryGB} GB`);
  lines.push(`- **Uptime:** ${s.uptime}`);
  lines.push('');

  // Runtimes
  lines.push('## Runtimes');
  lines.push('');
  for (const [name, info] of Object.entries(data.runtimes)) {
    if (info) lines.push(`- **${name}:** ${info.version}`);
  }
  lines.push('');

  // Package Managers
  lines.push('## Package Managers');
  lines.push('');
  for (const [name, info] of Object.entries(data.packageManagers)) {
    if (info) lines.push(`- **${name}:** ${info.version}`);
  }
  lines.push('');

  // Cloud CLIs
  lines.push('## Cloud & DevOps CLIs');
  lines.push('');
  for (const [name, info] of Object.entries(data.cloudCLIs)) {
    if (info) lines.push(`- **${name}:** ${info.version}`);
  }
  lines.push('');

  // Containers
  const c = data.containers;
  lines.push('## Environment Context');
  lines.push('');
  if (c.inDocker) lines.push('- **Running in Docker**');
  if (c.inWSL) lines.push('- **Running in WSL**');
  if (c.inCI) lines.push(`- **CI:** ${c.ciName || 'detected'}`);
  if (!c.inDocker && !c.inWSL && !c.inCI) lines.push('- Native host (no container/CI detected)');
  lines.push('');

  // Git
  if (data.git) {
    lines.push('## Git');
    lines.push('');
    lines.push(`- **version:** ${data.git.version}`);
    lines.push('');
  }

  // Project
  if (data.project) {
    const p = data.project;
    lines.push('## Project');
    lines.push('');
    lines.push(`- **Root:** ${p.root}`);
    if (p.type) lines.push(`- **Type:** ${p.type}`);
    if (p.packageManager) lines.push(`- **Package Manager:** ${p.packageManager}`);
    lines.push('');
  }

  return lines.join('\n');
}

function toCompact(data) {
  const parts = [];
  const s = data.system;
  parts.push(`${s.platform}/${s.arch}`);
  parts.push(`node:${data.runtimes.node?.version || '-'}`);
  parts.push(`npm:${data.runtimes.npm?.version || '-'}`);
  if (data.runtimes.python) parts.push(`python:${data.runtimes.python.version}`);
  if (data.runtimes.go) parts.push(`go:${data.runtimes.go.version}`);
  if (data.runtimes.rust) parts.push(`rust:${data.runtimes.rust.version}`);
  if (data.runtimes.deno) parts.push(`deno:${data.runtimes.deno.version}`);
  if (data.runtimes.bun) parts.push(`bun:${data.runtimes.bun.version}`);
  if (data.cloudCLIs.docker) parts.push(`docker:${data.cloudCLIs.docker.version}`);
  if (data.cloudCLIs.gh) parts.push(`gh:${data.cloudCLIs.gh.version}`);
  if (data.containers.inCI) parts.push('ci');
  if (data.containers.inDocker) parts.push('docker');
  return parts.join(' | ');
}

module.exports = { probe, toMarkdown, toCompact };