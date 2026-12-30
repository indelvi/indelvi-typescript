<!-- Copied from axiotypic/standards standards/shared/docs/triage-labels.md at v0.1.0. Change it there; the check-agent-standards action fails on local edits. If docs/agents/guides/triage-labels.md exists, read it too: it adds to this guide and wins where it is more specific. -->

# Triage labels

Use these labels when a skill names a triage role:

| Role and label | Meaning |
| --- | --- |
| `needs-triage` | A maintainer needs to evaluate the issue |
| `needs-info` | Waiting for more information from the reporter |
| `ready-for-agent` | Fully specified, ready for an unattended agent |
| `ready-for-human` | Needs a person to implement it |
| `wontfix` | Will not be done |

An issue normally has one triage label, beside its area and environment labels. Native issue type
and `Priority` are separate metadata; see [conventions.md](conventions.md#issue-metadata).
