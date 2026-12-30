// Compares the public API of each package with its record, <package>.api.md, so that a pull request shows every change.
//
//   pnpm api          Updates the records.
//   node eng/api.ts   Fails if a record is out of date, as CI does.
//
// Build first: this reads the types in dist.
import { mkdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { Extractor, ExtractorConfig, ExtractorLogLevel } from '@microsoft/api-extractor'
import { listPackages, root } from './workspace.ts'

const write = process.argv.includes('--write')
const reports = join(root, 'artifacts/api')
mkdirSync(reports, { recursive: true })

for (const { folder, manifest } of listPackages()) {
  const report = { logLevel: ExtractorLogLevel.Error, addToApiReportFile: false } as const
  const config = ExtractorConfig.prepare({
    packageJsonFullPath: join(folder, 'package.json'),
    configObjectFullPath: undefined,
    configObject: {
      projectFolder: folder,
      mainEntryPointFilePath: join(folder, 'dist/index.d.ts'),
      compiler: { tsconfigFilePath: join(folder, 'tsconfig.json') },
      apiReport: {
        enabled: true,
        reportFileName: basename(folder),
        reportFolder: folder,
        reportTempFolder: reports,
      },
      docModel: { enabled: false },
      dtsRollup: { enabled: false },
      tsdocMetadata: { enabled: false },
      newlineKind: 'lf',
      messages: {
        compilerMessageReporting: { default: report },
        extractorMessageReporting: {
          default: report,
          // Everything exported is public. A member that isn't has the tag @internal, and tsc leaves it out.
          'ae-missing-release-tag': { logLevel: ExtractorLogLevel.None },
          // Some names say all there is to say.
          'ae-undocumented': { logLevel: ExtractorLogLevel.None },
        },
        tsdocMessageReporting: { default: report },
      },
    },
  })

  const { succeeded, apiReportChanged } = Extractor.invoke(config, { localBuild: write, showVerboseMessages: false })
  if (!succeeded) {
    console.error(`${manifest.name}: run "pnpm api" and commit the change to its .api.md file.`)
    process.exitCode = 1
  } else if (apiReportChanged) {
    console.log(`${manifest.name}: updated the record of its API.`)
  }
}
