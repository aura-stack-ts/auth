import { docsLlms } from "@/lib/llms"

export const revalidate = false

export async function GET(_req: Request, { params }: RouteContext<"/llms.mdx/[[...slug]]">) {
    const { slug } = await params
    return (await docsLlms.serve(`/${slug?.join("/")}`)) ?? new Response(null, { status: 404 })
}

export async function generateStaticParams() {
    const params: { slug: string[] }[] = []
    for (const path of await docsLlms.files()) {
        if (/^(?:\/[^/]+)?\/docs/.test(path)) params.push({ slug: decodeURI(path).slice(1).split("/") })
    }
    return params
}
