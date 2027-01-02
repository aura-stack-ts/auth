import { revokeToken } from "@/api/revoke-token.ts"
import type { DisconnectProviderAPI } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const disconnectProvider = (ctx: RouterGlobalContext<any, any>): DisconnectProviderAPI => {
    return async (oauth, options) => {
        return revokeToken(ctx, { disconnect: true })(oauth, options)
    }
}
