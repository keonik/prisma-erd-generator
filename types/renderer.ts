import type { DML, DMLRendererOptions } from './dml'
import type { PrismaERDConfig } from './generator'

export interface RenderContext {
    output: string
    config: PrismaERDConfig
    tmpDir: string
    debug: boolean
    theme: string
}

export interface DiagramRenderer {
    name: string
    extensions: readonly string[]
    sourceExtension: string
    source(dml: DML, options: DMLRendererOptions): string
    write(source: string, ctx: RenderContext): Promise<void> | void
}
