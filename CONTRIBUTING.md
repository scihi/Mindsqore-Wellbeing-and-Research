# Contributing Guidelines

## Commit Discipline

- Commit after every meaningfully complete change, not just at the end of a long session. Follow a "one commit per phase/item" convention.
- Commit messages should clearly state what changed and why (e.g. `fix: handle edge case in data parsing because X`). Do not just write "fix" or "update". Future sessions (and the maintainer) need to be able to understand history without re-reading the whole diff.
- Never force-push or rewrite history in a way that discards prior commits, even to "clean up". History should be durable and inspectable, including sessions that later turn out to have been mistakes. Revert commits, don't erase them.
