import { getCSRFToken } from "@/client/get-csrf-token.ts"
import { createRedirectErrorPayload, parseJsonResponse, redirectIfConfigured } from "@/shared/utils/client.ts"
import type { ClientContext } from "@/client/context.ts"
import type { UpdateSessionClient, User } from "@/@types/index.ts"

export const updateSession = <DefaultUser extends User = User>(ctx: ClientContext): UpdateSessionClient<DefaultUser> => {
    return async (options) => {
        const defaultPayload = createRedirectErrorPayload({ session: null })
        try {
            const csrfToken = await getCSRFToken(ctx)
            const { session } = options ?? {}
            const redirectTo = ctx.getSafeRedirect(options)
            if (!session) {
                return defaultPayload
            }
            const user = session.user ?? {}
            const response = await ctx.client.patch("/session", {
                body: {
                    // @ts-ignore - Fix type here - go to @aura-stack/router.
                    user,
                    // @ts-ignore - Fix type here - go to @aura-stack/router.
                    expires: session.expires ? new Date(session.expires) : undefined,
                },
                searchParams: {
                    ...(redirectTo ? { redirectTo } : {}),
                    redirect: false,
                },
                headers: {
                    "X-CSRF-Token": csrfToken,
                    "Content-Type": "application/json",
                },
            })
            const payload = await parseJsonResponse(response, defaultPayload)
            return await redirectIfConfigured<UpdateSessionClient<DefaultUser>>(ctx, options, payload)
        } catch (error) {
            console.error("Error updating session:", error)
            return defaultPayload as unknown as UpdateSessionClient<DefaultUser>
        }
    }
}
