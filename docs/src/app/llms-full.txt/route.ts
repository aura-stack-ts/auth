import { docsLlms } from "@/lib/llms"
import { source } from "@/lib/source"

export const revalidate = false

export async function GET() {
    const pages: Promise<string>[] = []
    for (const page of source.getPages()) {
        pages.push(docsLlms.page(page))
    }
    return new Response(`> ${(await Promise.all(pages)).join("\n\n")}`)
}
