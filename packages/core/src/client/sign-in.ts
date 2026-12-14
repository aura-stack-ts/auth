import type { ClientContext } from "@/client/context.ts"
import type { LiteralUnion } from "@/@types/index.ts"
import type { BuiltInOAuthProvider } from "@/oauth/index.ts"
import type { SignInOptions, SignInReturn } from "@/@types/client.ts"

export const signIn = ({ client, getSafeRedirect, redirectFn }: ClientContext) => {
    return async <Options extends SignInOptions>(
        oauth: LiteralUnion<BuiltInOAuthProvider>,
        options?: Options
    ): Promise<SignInReturn<Options>> => {
        try {
            const redirectTo = getSafeRedirect(options)
            // @ts-ignore
            const response = await client.get("/signIn/:oauth", {
                params: {
                    oauth,
                },
                searchParams: {
                    redirectTo,
                    redirect: false,
                },
            })
            const json: any = await response.json()
            if (options?.redirect !== false && typeof window !== "undefined" && json?.signInURL) {
                await redirectFn(json.signInURL)
            }
            return json as unknown as SignInReturn<Options>
        } catch (error) {
            console.error("Error during sign-in:", error)
            return { success: false, redirect: false, signInURL: "/" } as unknown as SignInReturn<Options>
        }
    }
}
