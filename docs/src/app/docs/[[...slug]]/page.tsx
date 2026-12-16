import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { OpenAPIPage } from "@/components/api-page"
import { getMDXComponents } from "@/components/mdx-components"
import { createRelativeLink } from "fumadocs-ui/mdx"
import { getPageMarkdownUrl, type Page, source } from "@/lib/source"
import { LLMCopyButton, ViewOptions } from "@/components/ai/page-actions"
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/layouts/notebook/page"

export default async function Page(props: PageProps<"/docs/[[...slug]]">) {
    const params = await props.params
    const page = source.getPage(params.slug)
    if (!page) notFound()

    if (page.type === "openapi") {
        return (
            <DocsPage full>
                <DocsTitle>{page.data.title}</DocsTitle>
                <DocsBody>
                    <OpenAPIPage {...page.data.getOpenAPIPageProps()} />
                </DocsBody>
            </DocsPage>
        )
    }

    const { body: MDX, toc } = await page.data.load()
    const markdownUrl = getPageMarkdownUrl(page).url

    return (
        <DocsPage toc={toc} full={page.data.full}>
            <div className="flex flex-col gap-y-2 lg:flex-row lg:items-center lg:justify-between">
                <DocsTitle>{page.data.title}</DocsTitle>
                <div className="flex flex-row gap-2 items-center">
                    <LLMCopyButton markdownUrl={markdownUrl} />
                    <ViewOptions
                        markdownUrl={markdownUrl}
                        githubUrl={`https://github.com/aura-stack-ts/auth/blob/master/docs/src/content/docs/${page.path}`}
                    />
                </div>
            </div>
            <DocsDescription className="pb-6 border-b">{page.data.description}</DocsDescription>
            <DocsBody>
                <MDX
                    components={getMDXComponents({
                        a: createRelativeLink(source, page),
                    })}
                />
            </DocsBody>
        </DocsPage>
    )
}

export async function generateMetadata(props: PageProps<"/docs/[[...slug]]">): Promise<Metadata> {
    const params = await props.params
    const page = source.getPage(params.slug)
    if (!page) notFound()

    const image = {
        url: getPageImageUrl(page).url,
        width: 1200,
        height: 630,
    }

    return {
        title: page.data.title,
        description: page.data.description,
        openGraph: {
            url: page.url,
            images: [image],
        },
        twitter: {
            images: [image],
        },
    }
}

export function getPageImageUrl(page: Page) {
    const segments = [...page.slugs, "image.webp"]

    return {
        segments,
        url: `/og/${segments.join("/")}`,
    }
}

export async function generateStaticParams() {
    return source.generateParams()
}
