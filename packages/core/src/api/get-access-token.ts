import { getProviderTokens } from "@/api/get-provider-tokens.ts"
import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import type { AccessTokenAPI, AccessTokenAPIReturn } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const getAccessToken = (ctx: RouterGlobalContext<any, any>): AccessTokenAPI => {
    return async (oauth, options) => {
        const { success, tokens, headers, toResponse, ...error } = await getProviderTokens(ctx)(oauth, options)
        const status = toResponse().status

        return toAPIResponse<AccessTokenAPIReturn>({
            success,
            headers,
            ...error,
            accessToken: success ? tokens.accessToken : null,
            status,
        })
    }
}
