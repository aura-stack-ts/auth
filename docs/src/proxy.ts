import { NextRequest, NextResponse } from "next/server"
import { isMarkdownPreferred, rewritePath } from "fumadocs-core/negotiation"

const { rewrite: rewriteDocs } = rewritePath("/docs{/*path}", "/llms.mdx/docs{/*path}.md")

export default function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl
    const result = isMarkdownPreferred(request) && !/\.(md|txt)$/.test(pathname) && rewriteDocs(pathname)

    if (result) {
        return NextResponse.rewrite(new URL(result, request.nextUrl), {
            headers: { Vary: "Accept" },
        })
    }

    return NextResponse.next()
}
