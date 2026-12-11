import { defineConfig } from "fumadocs-mdx/config"
import { remarkAutoTypeTable, createGenerator } from "fumadocs-typescript"
import { remarkMdxMermaid, remarkMdxFiles } from "fumadocs-core/mdx-plugins"

const generator = createGenerator()

export default defineConfig({
    mdxOptions: {
        remarkPlugins: [[remarkAutoTypeTable, { generator }], remarkMdxMermaid, remarkMdxFiles],
    },
})
