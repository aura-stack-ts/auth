import { getCSRFToken, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { VerifyEmailChangeOptions, VerifyEmailChangeReturn } from "@/@types/index.ts"

export const verifyEmailChange = (ctx: ClientContext) => {
    return async <Options extends VerifyEmailChangeOptions>(options: Options): Promise<VerifyEmailChangeReturn<Options>> => {
        try {
            const redirectTo = ctx.getSafeRedirect(options)
            const csrfToken = await getCSRFToken(ctx)
            const response = await ctx.client.get("/email/change/verify", {
                searchParams: { token: options.payload.token, ...(redirectTo ? { redirectTo } : {}), redirect: false },
                headers: { "X-CSRF-Token": csrfToken },
            })
            const json = await redirectIfConfigured(ctx, options, response)
            return json as unknown as VerifyEmailChangeReturn<Options>
        } catch (error) {
            console.error("Error verifying email change:", error)
            return { success: false, redirect: false, redirectURL: null } as unknown as VerifyEmailChangeReturn<Options>
        }
    }
}
