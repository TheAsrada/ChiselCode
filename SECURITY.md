<a name="сообщение-об-уязвимости"></a>

# Reporting a vulnerability

<a name="версия-и-область-проблемы"></a>

## Version and problem area

Specify the exact version (`chisel --version`) or SHA of the commit. If possible without risk to the data, check the reproduction on [latest release](https://github.com/TheAsrada/ChiselCode/releases/latest). The presence of an old version in the release history does not in itself mean that it receives security fixes.

Technical limitations and data handling are described in [security model](docs/security.md).

<a name="приватный-отчёт"></a>

## Private report

Do not open a public GitHub issue for a suspected vulnerability. Use the repository's private Security Advisory channel if available, or contact the owner via GitHub to arrange private transfer of details.

Include in your report:

- Version, platform and prerequisites.
- Minimal steps to reproduce the issue.
- Expected and actual behavior, possible impact.

Do not include provider keys, credentials, private sources, or unnecessary exploit details. A minimal example to show the problem is enough.

Once we receive the report, we will assess the impact and agree on corrections and disclosures where applicable.
