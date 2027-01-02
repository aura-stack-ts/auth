import { getCSRFToken } from "@/client/get-csrf-token.ts"
import type { ClientContext } from "@/client/context.ts"
import type { DisconnectProviderClient } from "@/@types/index.ts"

export const disconnectProvider = (ctx: ClientContext): DisconnectProviderClient => {
    return async (oauth) => {
        try {
            const csrfToken = await getCSRFToken(ctx)
            const response = await ctx.client.delete("/providers/:oauth", {
                params: { oauth },
                headers: { "X-CSRF-Token": csrfToken },
            })
            const json = await response.json()
            return json?.success === true
        } catch (error) {
            console.error("Error disconnecting provider:", error)
            return false
        }
    }
}
