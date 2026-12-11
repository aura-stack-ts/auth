import type { MDXComponents } from "mdx/types"
import defaultMdxComponents from "fumadocs-ui/mdx"
import { AutoTypeTable } from "fumadocs-typescript/ui"
import { createFileSystemGeneratorCache, createGenerator } from "fumadocs-typescript"
import * as Files from "fumadocs-ui/components/files"
import * as TabsComponents from "fumadocs-ui/components/tabs"
import * as StepComponents from "fumadocs-ui/components/steps"
import * as AccordionComponents from "fumadocs-ui/components/accordion"
import { Mermaid } from "@/components/mdx/mermaid"

const generator = createGenerator({
    cache: createFileSystemGeneratorCache(".next/fumadocs-typescript"),
})

export function getMDXComponents(components?: MDXComponents): MDXComponents {
    return {
        ...defaultMdxComponents,
        AutoTypeTable: (props) => <AutoTypeTable {...props} generator={generator} />,
        Mermaid,
        ...TabsComponents,
        ...StepComponents,
        ...AccordionComponents,
        ...Files,
        ...components,
    }
}

export const useMDXComponents = getMDXComponents
declare global {
    type MDXProvidedComponents = ReturnType<typeof getMDXComponents>
}
