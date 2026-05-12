#!/usr/bin/env node
'use strict';

const { probe, toMarkdown, toCompact } = require('./index.js');

const args = process.argv.slice(2);
let format = 'markdown';
let projectPath = null;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--format' || args[i] === '-f') {
    format = args[++i];
  } else if (args[i] === '--json') {
    format = 'json';
  } else if (args[i] === '--compact' || args[i] === '-c') {
    format = 'compact';
  } else if (args[i] === '--markdown' || args[i] === '-m') {
    format = 'markdown';
  } else if (args[i] === '--project' || args[i] === '-p') {
    projectPath = args[++i];
  } else if (args[i] === '--help' || args[i] === '-h') {
    console.log(`
env-probe — Detect your dev environment in one command.

Usage:
  env-probe [options]

Options:
  --format, -f <fmt>   Output format: json, markdown, compact (default: markdown)
  --json               Shorthand for --format json
  --compact, -c        Shorthand for --format compact
  --markdown, -m       Shorthand for --format markdown
  --project, -p <dir>  Include project detection for the given directory
  --help, -h           Show this help message

Examples:
  env-probe                    # Markdown summary
  env-probe --json             # Full JSON for programmatic use
  env-probe --compact          # Single-line compact summary
  env-probe -p /path/to/repo  # Include project type detection
`);
    process.exit(0);
  }
}

if (projectPath === null) {
  // Auto-detect: if we're inside a git repo, use its root
  const { execSync } = require('child_process');
  try {
    projectPath = execSync('git rev-parse --show-toplevel 2>/dev/null', { encoding: 'utf8' }).trim();
  } catch {
    // Not in a git repo, that's fine
  }
}

const data = probe({ path: projectPath });

switch (format) {
  case 'json':
    console.log(JSON.stringify(data, null, 2));
    break;
  case 'compact':
    console.log(toCompact(data));
    break;
  case 'markdown':
  default:
    console.log(toMarkdown(data));
    break;
}