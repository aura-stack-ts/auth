import { source } from "@/lib/source"
import { llms } from "fumadocs-core/source"

export const docsLlms = llms(source, {
    renderPage: async (page) => {
        if (page.type === "openapi") {
            return JSON.stringify(page.data.getSchema().bundled, null, 2)
        }

        return `# ${page.data.title} (${page.url})
        ${await page.data.getText("processed")}`
    },
    filter: (page) => page.slugs[0] !== "drafts",
})
