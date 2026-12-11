import { defineDocs } from "fumadocs-mdx/macro"
import { openapi } from "@/lib/openapi"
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

export const source = loader(
    {
        docs: docs.toFumadocsSource(),
        openapi: await openapi.staticSource({
            baseDir: "rest-api/(generated)",
            per: "operation",
            groupBy: "tag",
            meta: {
                folderStyle: "separator",
            },
        }),
    },
    {
        baseUrl: "/docs",
        plugins: [openapi.loaderPlugin(), lucideIconsPlugin()],
    }
)

const pages = source.getPages()

pages
    .filter((nose) => nose.data.title?.includes("rest-api"))
    .map((nose) => {
        console.log(nose.data.title, nose.path)
    })

export type Page = (typeof source)["$inferPage"]

export function getPageImage(page: InferPageType<typeof source>) {
    const segments = [...page.slugs, "image.png"]

    return {
        segments,
        url: `/og/docs/${segments.join("/")}`,
    }
}

export function getPageMarkdownUrl(page: (typeof source)["$inferPage"]) {
    const segments = [...page.slugs, "content.md"]

    return {
        segments,
        url: `/docs/${segments.join("/")}`,
    }
}
