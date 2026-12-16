import { source } from "@/lib/source"
import { baseOptions } from "@/lib/layout.shared"
import { DocsLayout } from "fumadocs-ui/layouts/notebook"

export default function Layout({ children }: LayoutProps<"/docs">) {
    const { nav, ...base } = baseOptions()

    return (
        <DocsLayout
            tree={source.pageTree}
            {...base}
            sidebar={{ collapsible: false }}
            tabMode="navbar"
            nav={{ ...nav, mode: "top" }}
        >
            {children}
        </DocsLayout>
    )
}
