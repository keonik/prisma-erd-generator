export interface PrismaERDConfig {
    theme?: string
    /** which diagram renderer to use: 'mermaid' (default), 'graphviz', 'mermaid-v13' or 'eel' */
    renderer?: string
    mmdcPath?: string
    /** path to the eel binary, when it is not on PATH */
    eelPath?: string
    /** 'true' for eel's quicker layout */
    eelFast?: string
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
