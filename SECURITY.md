# Security policy

## Supported versions

Only the latest release is supported. Fixes go into the next release. To hear about new releases, watch this repository
on GitHub.

## What to report

Report a problem in private if someone could use it to harm a program that uses a package, or the people who rely on that
program. Examples are:

- Input that makes a package use far more time or memory than its size explains, or that ends the process.
- Input that changes the behavior of unrelated objects, such as through `__proto__`.
- An error message that contains the data that a package read, where its documentation does not say that it can.
- A way for someone else to change a published package or the workflow that publishes it.

If a wrong result or another error has no effect on security, open a
[public issue](https://github.com/indelvi/indelvi-typescript/issues/new/choose). If you are unsure, report it in
private.

## Report a problem

Do not open a public issue or pull request for a security problem. Report it in private on GitHub:

1. Sign in to GitHub and open the
   [private report form](https://github.com/indelvi/indelvi-typescript/security/advisories/new).
2. Name the package and its version. Say what an attacker could do, and give the steps or code that show the problem.
3. Submit the report.

A maintainer aims to reply within 7 days. There is no set time for a fix, because it depends on the problem. Please keep
the report private while it is open. If you plan to publish your findings, say when in the report.
