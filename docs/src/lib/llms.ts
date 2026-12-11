import { source } from "@/lib/source"
import { llms } from "fumadocs-core/source"

export const docsLlms = llms(source, {
    renderPage: async (page) => `# ${page.data.title} (${page.url})
${await page.data.getText("processed")}`,
    filter: (page) => page.slugs[0] !== "drafts",
    section(folder) {
        if (folder.root) return { collapse: true }
        return folder.index !== undefined
    },
})
