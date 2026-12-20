import type { GeneratorOptions } from '@prisma/generator-helper'
import * as path from 'node:path'
import * as child_process from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import { pathToFileURL } from 'node:url'
import * as dotenv from 'dotenv'
import type { Configuration as PuppeteerConfiguration } from 'puppeteer'
import type { PrismaERDConfig } from '@/types/generator'
import type {
    DML,
    DMLRendererOptions,
    DMLEnum,
    DMLModel,
    DMLField,
} from '@/types/dml'
import type { MermaidConfig } from 'mermaid'
import type { DiagramRenderer, RenderContext } from '@/types/renderer'
import { graphvizRenderer } from './renderers/graphviz'
import { writeMermaidV13 } from './renderers/mermaid-v13'
import { writeEel } from './renderers/eel'

dotenv.config()

const sanitizeComment = (comment: string) =>
    comment.replace(/"/g, "'").replace(/\s+/g, ' ').trim()

function renderDml(dml: DML, options?: DMLRendererOptions) {
    const {
        tableOnly = false,
        ignoreEnums = false,
        ignoreViews = false,
        ignorePattern = [],
        includeRelationFromFields = false,
        disableEmoji = false,
        sortFields = false,
        includeComments = false,
        usePrismaNames = false,
        showIndexes = false,
    } = options ?? {}

    const diagram = 'erDiagram'

    const displayName = (entity: { name: string; dbName?: string | null }) =>
        usePrismaNames ? entity.name : entity.dbName || entity.name

    let models = dml.models
    if (ignoreViews && dml.views) {
        const viewNames = new Set(dml.views.map((v) => v.name))
        models = models.filter((m) => !viewNames.has(m.name))
    }

    if (ignorePattern.length > 0) {
        models = models.filter(
            (m) => !matchesIgnorePattern(m.name, ignorePattern)
        )
    }

    const modellikes = models.concat(dml.types)
    const enums =
        tableOnly || ignoreEnums
            ? ''
            : dml.enums
                  .map(
                      (model: DMLEnum) => `
        ${displayName(model)} {
            ${model.values
                .map(
                    (value) =>
                        `${value.name || value.dbName} ${
                            value.dbName || value.name
                        }`
                )
                .join('\n')}
        }
    `
                  )
                  .join('\n\n')

    const pkSigil = disableEmoji ? 'PK' : '🗝️'
    const nullableSigil = disableEmoji ? 'nullable' : '❓'
    const uniqueSigil = disableEmoji ? 'UK' : '🔒'
    const indexSigil = disableEmoji ? 'IDX' : '🔍'
    const getShownFields = (model: DMLModel) => {
        const fields = model.fields.filter(
            isFieldShownInSchema(model, includeRelationFromFields)
        )

        return sortFields
            ? fields.sort((a, b) => a.name.localeCompare(b.name))
            : fields
    }
    const classes = modellikes
        .map(
            (model) =>
                `  "${displayName(model)}" {
${
    tableOnly
        ? ''
        : getShownFields(model)
              .map((field) => {
                  const notes = []
                  if (
                      field.isId ||
                      model.primaryKey?.fields?.includes(field.name)
                  ) {
                      notes.push(pkSigil)
                  }
                  if (!field.isRequired) {
                      notes.push(nullableSigil)
                  }
                  if (showIndexes && field.isUnique) {
                      notes.push(uniqueSigil)
                  }
                  if (showIndexes && field.isIndexed) {
                      notes.push(indexSigil)
                  }
                  if (includeComments && field.documentation) {
                      notes.push(sanitizeComment(field.documentation))
                  }

                  return `    ${field.type.trimStart()} ${field.name.replace(
                      /^_/,
                      'z_'
                  )} ${notes.length ? `"${notes.join(' ')}"` : ''}`
              })
              .join('\n')
}
    }
  `
        )
        .join('\n\n')

    let relationships = ''
    for (const model of modellikes) {
        for (const field of model.fields) {
            const isEnum = field.kind === 'enum'
            if (isEnum && (tableOnly || ignoreEnums)) {
                continue
            }

            const relationshipName = `${isEnum ? 'enum:' : ''}${field.name}`
            const thisSide = `"${displayName(model)}"`
            const otherEntity =
                modellikes.find(
                    (ml) => ml.name === field.type || ml.dbName === field.type
                ) ??
                dml.enums.find(
                    (e) => e.name === field.type || e.dbName === field.type
                )
            const otherSide = `"${
                otherEntity ? displayName(otherEntity) : field.type
            }"`
            if (
                (field.relationFromFields &&
                    field.relationFromFields.length > 0) ||
                isEnum
            ) {
                const otherModel = modellikes.find(
                    (model) =>
                        model.name === field.type || model.dbName === field.type
                )

                const otherField = otherModel?.fields.find(
                    ({ relationName }) => relationName === field.relationName
                )

                let thisSideMultiplicity = '||'
                if (otherField?.isList) {
                    thisSideMultiplicity = '}o'
                } else if (!otherField?.isRequired) {
                    thisSideMultiplicity = '|o'
                }

                let otherSideMultiplicity = '||'
                if (field.isList) {
                    otherSideMultiplicity = '}o'
                } else if (!field.isRequired) {
                    otherSideMultiplicity = '|o'
                }

                relationships += `    ${thisSide} ${thisSideMultiplicity}--${otherSideMultiplicity} ${otherSide} : "${relationshipName}"\n`
            } else if (
                modellikes.find(
                    (m) => m.name === field.type || m.dbName === field.type
                ) &&
                field.relationFromFields?.length === 0
            ) {
                const otherModel = modellikes.find(
                    (m) => m.name === field.type || m.dbName === field.type
                )
                if (otherModel) {
                    const otherField = otherModel.fields.find(
                        ({ relationName }) =>
                            relationName === field.relationName
                    )
                    const isOtherSideOneToMany =
                        otherField?.relationFromFields &&
                        otherField.relationFromFields.length > 0

                    if (!isOtherSideOneToMany) {
                        const thisIndex = modellikes.indexOf(model)
                        const otherIndex = modellikes.indexOf(otherModel)
                        if (thisIndex < otherIndex) {
                            relationships += `    ${thisSide} o{--}o ${otherSide} : ""\n`
                        }
                    }
                }
            } else if (field.kind === 'object') {
                const otherSideCompositeType = dml.types.find(
                    (model) =>
                        model.name.replace(/^_/, 'z_').replace(/\s/g, '') ===
                        field.type
                )
                if (otherSideCompositeType) {
                    let thisSideMultiplicity = '||'
                    if (field.isList) {
                        thisSideMultiplicity = '}o'
                    } else if (!field.isRequired) {
                        thisSideMultiplicity = '|o'
                    }

                    const otherField = otherSideCompositeType?.fields.find(
                        ({ relationName }) =>
                            relationName === field.relationName
                    )

                    const otherSideMultiplicity = thisSideMultiplicity
                    if (otherField?.isList) {
                        thisSideMultiplicity = 'o{'
                    } else if (!otherField?.isRequired) {
                        thisSideMultiplicity = 'o|'
                    }

                    relationships += `    ${thisSide} ${thisSideMultiplicity}--${otherSideMultiplicity} "${displayName(
                        otherSideCompositeType
                    )}" : "${relationshipName}"\n`
                }
            }
        }
    }

    return `${diagram}\n${enums}\n${classes}\n${relationships}`
}

const isFieldShownInSchema =
    (model: DMLModel, includeRelationFromFields: boolean) =>
    (field: DMLField) => {
        if (includeRelationFromFields) {
            return field.kind !== 'object'
        }

        return (
            field.kind !== 'object' &&
            !model.fields.find(({ relationFromFields }) =>
                relationFromFields?.includes(field.name)
            )
        )
    }

export const extractViewNames = (dataModel: string): string[] => {
    const viewNames: string[] = []
    const lines = dataModel?.split('\n') || []

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i]?.trim()
        if (!line) continue
        const viewMatch = line.match(/^view\s+(\w+)\s*{/)
        if (viewMatch && viewMatch[1]) {
            viewNames.push(viewMatch[1])
        }
    }

    return viewNames
}

export const extractIndexedFields = (
    dataModel: string
): Record<string, string[]> => {
    const indexed: Record<string, string[]> = {}
    let currentModel: string | null = null

    for (const rawLine of dataModel?.split('\n') ?? []) {
        const line = rawLine.trim()

        const modelMatch = line.match(/^model\s+(\w+)\s*{/)
        if (modelMatch?.[1]) {
            currentModel = modelMatch[1]
            continue
        }
        if (line === '}') {
            currentModel = null
            continue
        }
        if (!currentModel) continue

        const indexMatch = line.match(
            /^@@index\(\s*(?:fields\s*:\s*)?\[([^\]]+)\]/
        )
        if (!indexMatch?.[1]) continue

        const fields = indexMatch[1]
            .split(',')
            .map((field) => field.split('(')[0]?.trim())
            .filter((field): field is string => Boolean(field))

        indexed[currentModel] = (indexed[currentModel] ?? []).concat(fields)
    }

    return indexed
}

export const markIndexedFields = (
    dmlModels: DMLModel[],
    dataModel: string
): DMLModel[] => {
    const indexedByModel = extractIndexedFields(dataModel)

    return dmlModels.map((model) => {
        const indexed = new Set([
            ...(indexedByModel[model.name] ?? []),
            ...(model.uniqueFields ?? []).flat(),
        ])

        for (const field of model.fields) {
            if (indexed.has(field.name)) {
                field.isIndexed = true
            }
        }

        return model
    })
}

export const patternToRegex = (pattern: string): RegExp => {
    const escaped = pattern
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*')
        .replace(/\?/g, '.')

    return new RegExp(`^${escaped}$`)
}

export const matchesIgnorePattern = (
    modelName: string,
    patterns: string[]
): boolean => {
    return patterns.some((pattern) => {
        const regex = patternToRegex(pattern)
        return regex.test(modelName)
    })
}

export const binaryCandidates = (binPath: string) =>
    process.platform === 'win32'
        ? [binPath, `${binPath}.cmd`, `${binPath}.exe`, `${binPath}.ps1`]
        : [binPath]

export const resolveBinary = (binPath: string) =>
    binaryCandidates(binPath).find((candidate) => fs.existsSync(candidate))

const findMmdc = (): string | undefined => {
    try {
        const found = child_process
            .execSync('find ../.. -name mmdc', {
                stdio: ['ignore', 'pipe', 'ignore'],
            })
            .toString()
            .split('\n')
            .filter((line) => line)
            .pop()

        return found && fs.existsSync(found) ? path.resolve(found) : undefined
    } catch {
        return undefined
    }
}

const missingMermaidCliMessage = (searchedPath: string) =>
    `
prisma-erd-generator: could not find the mermaid CLI (mmdc).

Rendering to .svg, .png or .pdf needs @mermaid-js/mermaid-cli, which is an
optional peer dependency so that it is not installed for everyone:

    npm i -D @mermaid-js/mermaid-cli puppeteer

Already installed? Point the generator at the binary instead:

    generator erd {
      provider = "prisma-erd-generator"
      mmdcPath = "node_modules/.bin"
    }

Don't need an image? Markdown output renders with no browser at all:

    output = "../ERD.md"

Searched ${searchedPath} and \`find ../.. -name mmdc\`.
`

export const mapPrismaToDb = (dmlModels: DMLModel[]) => {
    return dmlModels.map((model) => {
        return {
            ...model,
            fields: model.fields.map((field) => {
                if (field.dbName) {
                    field.name = field.dbName
                        .replace(/^_/, 'z_')
                        .replace(/\s/g, '')
                }

                return field
            }),
        }
    })
}

export default async (options: GeneratorOptions) => {
    try {
        const output = options.generator.output?.value || './prisma/ERD.svg'
        const config = options.generator.config as PrismaERDConfig

        const theme: MermaidConfig['theme'] =
            (config.theme as MermaidConfig['theme']) ?? 'forest'
        const tableOnly = config.tableOnly === 'true'
        const disableEmoji = config.disableEmoji === 'true'
        const ignoreEnums = config.ignoreEnums === 'true'
        const ignoreViews = config.ignoreViews === 'true'
        const ignorePattern = config.ignorePattern
            ? config.ignorePattern.split(',').map((p) => p.trim())
            : []
        const includeRelationFromFields =
            config.includeRelationFromFields === 'true'
        const sortFields = config.sortFields === 'true'
        const includeComments = config.includeComments === 'true'
        const usePrismaNames = config.usePrismaNames === 'true'
        const showIndexes = config.showIndexes === 'true'
        const rendererName = config.renderer || 'mermaid'
        const disabled =
            process.env.DISABLE_ERD === 'true' || config.disabled === 'true'
        const debug =
            config.erdDebug === 'true' || Boolean(process.env.ERD_DEBUG)

        if (debug) {
            console.log('debug mode enabled')
            console.log('config', config)
        }

        if (disabled) {
            return console.log('ERD generator is disabled')
        }

        const tmpDir = fs.mkdtempSync(`${os.tmpdir() + path.sep}prisma-erd-`)

        if (!options.dmmf?.datamodel) {
            throw new Error('Datamodel is missing from generator options')
        }

        const dml: DML = JSON.parse(
            JSON.stringify(options.dmmf.datamodel)
        ) as DML

        if (debug && dml) {
            fs.mkdirSync(path.resolve('prisma/debug'), { recursive: true })
            const dataModelFile = path.resolve('prisma/debug/1-datamodel.json')
            fs.writeFileSync(dataModelFile, JSON.stringify(dml, null, 2))
            console.log(`data model written to ${dataModelFile}`)
        }

        dml.models = markIndexedFields(dml.models, options.datamodel)

        if (!usePrismaNames) {
            dml.models = mapPrismaToDb(dml.models)
        }

        if (!dml.types) {
            dml.types = []
        }

        const viewNames = extractViewNames(options.datamodel)
        dml.views = dml.models.filter((model) => viewNames.includes(model.name))
        if (debug && dml.models) {
            const mapAppliedFile = path.resolve(
                'prisma/debug/2-datamodel-map-applied.json'
            )
            fs.writeFileSync(mapAppliedFile, JSON.stringify(dml, null, 2))
            console.log(`applied @map to fields written to ${mapAppliedFile}`)
        }

        const renderer = renderers[rendererName]
        if (!renderer) {
            throw new Error(
                `Unknown renderer "${rendererName}". Available: ${Object.keys(
                    renderers
                ).join(', ')}.`
            )
        }

        const extension = path.extname(output).toLowerCase()
        if (!renderer.extensions.includes(extension)) {
            throw new Error(
                `The ${renderer.name} renderer cannot write "${extension}" files. ` +
                    `It supports ${renderer.extensions.join(
                        ', '
                    )}. Change \`output\`, or pick a renderer that supports it.`
            )
        }

        const source = renderer.source(dml, {
            tableOnly,
            ignoreEnums,
            ignoreViews,
            ignorePattern,
            includeRelationFromFields,
            disableEmoji,
            sortFields,
            includeComments,
            usePrismaNames,
            showIndexes,
        })

        if (debug && source) {
            const sourceFile = path.resolve(
                `prisma/debug/3-${renderer.name}${renderer.sourceExtension}`
            )
            fs.writeFileSync(sourceFile, source)
            console.log(`${renderer.name} source written to ${sourceFile}`)
        }

        if (!source)
            throw new Error(
                `failed to construct ${renderer.name} source from dml`
            )

        return await renderer.write(source, {
            output,
            config,
            tmpDir,
            debug,
            theme: theme as string,
        })
    } catch (error) {
        console.error(error)
        throw error
    }
}

const mermaidRenderer: DiagramRenderer = {
    name: 'mermaid',
    extensions: ['.md', '.mmd', '.svg', '.png', '.pdf'],
    sourceExtension: '.mmd',
    source: renderDml,
    async write(mermaid: string, ctx: RenderContext) {
        const { output, config, tmpDir, debug, theme } = ctx

        if (output.endsWith('.md'))
            return fs.writeFileSync(output, `\`\`\`mermaid\n${mermaid}\`\`\`\n`)

        if (output.endsWith('.mmd')) return fs.writeFileSync(output, mermaid)

        let mermaidCliNodePath = path.resolve(
            path.join(config.mmdcPath || 'node_modules/.bin', 'mmdc')
        )

        const tempMermaidFile = path.resolve(path.join(tmpDir, 'prisma.mmd'))
        fs.writeFileSync(tempMermaidFile, mermaid)

        const defaultMermaidConfig: MermaidConfig = {
            deterministicIds: true,
            maxTextSize: 90000,
            er: {
                useMaxWidth: true,
            },
            htmlLabels: false,
            theme: theme as MermaidConfig['theme'],
        }
        let mermaidConfig = defaultMermaidConfig

        if (config?.mermaidConfig) {
            const configPath = path.resolve(config.mermaidConfig)
            const imported = await import(pathToFileURL(configPath).href)
            const importedMermaidConfig = imported.default ?? imported
            if (debug) {
                console.log('imported mermaid config: ', importedMermaidConfig)
            }
            mermaidConfig = {
                ...defaultMermaidConfig,
                ...importedMermaidConfig,
            }
        }

        const tempConfigFile = path.resolve(path.join(tmpDir, 'config.json'))
        fs.writeFileSync(tempConfigFile, JSON.stringify(mermaidConfig))

        if (config.mmdcPath) {
            const resolved = resolveBinary(mermaidCliNodePath)
            if (!resolved) {
                throw new Error(
                    `\nMermaid CLI provided path does not exist. \n${mermaidCliNodePath}`
                )
            }
            mermaidCliNodePath = resolved
        } else {
            const resolved = resolveBinary(mermaidCliNodePath) ?? findMmdc()
            if (!resolved) {
                throw new Error(missingMermaidCliMessage(mermaidCliNodePath))
            }
            mermaidCliNodePath = resolved
        }

        let puppeteerConfig = config.puppeteerConfig
        if (puppeteerConfig && !fs.existsSync(puppeteerConfig)) {
            throw new Error(
                `Puppeteer config file "${puppeteerConfig}" does not exist`
            )
        }

        if (!puppeteerConfig) {
            const tempPuppeteerConfigFile = path.resolve(
                path.join(tmpDir, 'puppeteerConfig.json')
            )
            const puppeteerConfigJson: PuppeteerConfiguration & {
                args?: string[]
            } = {
                logLevel: debug ? 'warn' : 'error',
            }

            if (os.platform() === 'darwin' && os.arch() === 'arm64') {
                try {
                    const systemChromium = child_process
                        .execSync('which chromium', {
                            stdio: ['ignore', 'pipe', 'ignore'],
                        })
                        .toString()
                        .trim()

                    if (systemChromium) {
                        puppeteerConfigJson.executablePath = systemChromium
                        puppeteerConfigJson.args = ['--no-sandbox']
                    }
                } catch {
                    if (debug) {
                        console.log(
                            'no `chromium` on PATH; using the browser puppeteer manages'
                        )
                    }
                }
            }
            fs.writeFileSync(
                tempPuppeteerConfigFile,
                JSON.stringify(puppeteerConfigJson)
            )
            puppeteerConfig = tempPuppeteerConfigFile
        }

        const mermaidCommand = `"${mermaidCliNodePath}" -i "${tempMermaidFile}" -o "${output}" -c "${tempConfigFile}" -p "${puppeteerConfig}"`
        if (debug && mermaidCommand)
            console.log('mermaid command: ', mermaidCommand)
        child_process.execSync(mermaidCommand)

        if (!fs.existsSync(output)) {
            throw new Error(
                `Issue generating ER Diagram. Expected ${output} to be created`
            )
        }
    },
}

const mermaidV13Renderer: DiagramRenderer = {
    name: 'mermaid-v13',
    extensions: ['.md', '.mmd', '.svg', '.png'],
    sourceExtension: '.mmd',
    source: renderDml,
    write: (mermaid, ctx) => writeMermaidV13(mermaid, ctx),
}

const eelRenderer: DiagramRenderer = {
    name: 'eel',
    extensions: ['.md', '.mmd', '.svg', '.png', '.excalidraw'],
    sourceExtension: '.mmd',
    source: renderDml,
    write: (mermaid, ctx) => writeEel(mermaid, ctx),
}

const renderers: Record<string, DiagramRenderer> = {
    mermaid: mermaidRenderer,
    graphviz: graphvizRenderer,
    'mermaid-v13': mermaidV13Renderer,
    eel: eelRenderer,
}
