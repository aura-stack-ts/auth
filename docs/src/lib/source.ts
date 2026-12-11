import { defineDocs } from "fumadocs-mdx/macro"
import { type InferPageType, loader } from "fumadocs-core/source"
import { pageSchema, metaSchema } from "fumadocs-core/source/schema"
import { lucideIconsPlugin } from "fumadocs-core/source/lucide-icons"

const docs = defineDocs({
    dir: "src/content/docs",
    docs: {
        schema: pageSchema,
    },
    meta: {
        schema: metaSchema,
    },
})

export const source = loader({
    baseUrl: "/docs",
    source: docs.toFumadocsSource(),
    plugins: [lucideIconsPlugin()],
})

export type Page = (typeof source)["$inferPage"]

export function getPageImage(page: InferPageType<typeof source>) {
    const segments = [...page.slugs, "image.png"]

    return {
        segments,
        url: `/og/docs/${segments.join("/")}`,
    }
}

export async function getLLMText(page: InferPageType<typeof source>) {
    const processed = await page.data.getText("processed")
    return `# ${page.data.title}

${processed}`
}

export function getPageMarkdownUrl(page: (typeof source)["$inferPage"]) {
    const segments = [...page.slugs, "content.md"]

    return {
        segments,
        url: `/docs/${segments.join("/")}`,
    }
}
