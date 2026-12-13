export interface PrismaERDConfig {
    theme?: string
    /** which diagram renderer to use: 'mermaid' (default), 'graphviz', 'mermaid-v13' or 'diagrid' */
    renderer?: string
    mmdcPath?: string
    /** path to the diagrid binary, when it is not on PATH */
    diagridPath?: string
    /** 'true' for diagrid's quicker layout */
    diagridFast?: string
    tableOnly?: string
    disableEmoji?: string
    ignoreEnums?: string
    ignoreViews?: string
    ignorePattern?: string
    includeRelationFromFields?: string
    sortFields?: string
    includeComments?: string
    usePrismaNames?: string
    showIndexes?: string
    erdDebug?: string
    puppeteerConfig?: string
    mermaidConfig?: string
    disabled?: string
}
