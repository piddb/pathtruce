// Windows also reserves superscript 1, 2 and 3 in device names.
const device = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³]) *(\.|$)/i;
const forbidden = /[<>:"\\|?*\x00-\x1f]/;

/** Check an iterable of repository-relative paths with forward slashes. */
export function checkPaths(paths) {
  const seen = new Set();
  const firstSpelling = new Map();
  const issues = [];

  for (const file of paths) {
    let path = '';
    for (const part of file.split('/')) {
      path = path ? path + '/' + part : part;
      if (seen.has(path)) continue;
      seen.add(path);

      if (device.test(part)) issues.push({ rule: 'windows-device', path });
      if (forbidden.test(part)) issues.push({ rule: 'windows-character', path });
      if (/[. ]$/.test(part)) issues.push({ rule: 'windows-ending', path });

      // Compare directories too, even when they contain different files.
      const key = path.normalize('NFC').toLowerCase().normalize('NFC');
      const other = firstSpelling.get(key);
      if (other === undefined) firstSpelling.set(key, path);
      else issues.push({ rule: 'collision', path, other });
    }
  }
  return issues;
}
