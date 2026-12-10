import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared"

export function baseOptions(): BaseLayoutProps {
    return {
        nav: {
            title: "Aura Auth",
        },
        links: [
            //{
            //    type: "main",
            //    text: "idk",
            //    url: "https://aura-stack-auth.vercel.app/",
            //    description: "idk desc",
            //    on: "nav",
            //    active: "url",
            //},
        ],
        githubUrl: "https://github.com/aura-stack-ts/auth",
    }
}
