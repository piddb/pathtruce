# Pathtruce

Catch filenames that can break a Git checkout on another operating system. Pathtruce reads the Git index locally, including staged additions. It never changes your files or sends paths over the network.

For example, a Linux checkout can contain both `Docs/start.md` and `docs/api.md`. On a case-insensitive filesystem, those directories can merge. Pathtruce flags the directory names even though the filenames differ.

## Run it

With Git and Node.js 20 or newer installed, run this from any directory inside the repository you want to check.

```sh
npx --yes github:piddb/pathtruce
```

Example output for a repository with three tracked files

```text
Paths can resolve to the same name: "docs" and "Docs"
Reserved Windows device name: "src/CON.txt"
Checked 3 paths. Found 2 issues.
```

Add `--json` for a report with a path count and an array of issues. Exit code `0` means clean, `1` means issues were found, and `2` means the check could not finish.

## Fix a warning

| Rule | What to change |
| --- | --- |
| `collision` | Give distinct files distinct names. Use one spelling for a shared directory and update imports. |
| `windows-device` | Rename reserved names such as `CON.txt` or `AUX`, even when used as directories. |
| `windows-character` | Replace forbidden characters such as a colon, backslash or control character. |
| `windows-ending` | Remove trailing periods and spaces. |

For a case-only rename on a case-insensitive filesystem, use a temporary name that doesn't already exist.

```sh
git mv Docs docs-temp
git mv docs-temp docs
```

If both spellings already exist, reconcile them on a case-sensitive filesystem first. Stage the changes and run the check again.

## Scope

Pathtruce compares UTF-8 paths using NFC normalization and lowercasing. Filesystem rules vary, so this is a portability check with possible false positives and missed collisions. It skips untracked files, submodule contents and path length limits. Invalid UTF-8 or Git output over 128 MiB causes an error.

## Contribute

Clone the project and run the tests locally. No dependency installation is required.

```sh
git clone https://github.com/piddb/pathtruce.git
cd pathtruce
node --test
node cli.js --json
```

For a missed warning or false positive, include the smallest set of example paths and the affected operating system in an issue. Tests can use strings directly, so you can cover a filename even if your machine refuses to create it.

[MIT license](LICENSE)
