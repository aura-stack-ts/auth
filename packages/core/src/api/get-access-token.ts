import { getProviderTokens } from "@/api/get-provider-tokens.ts"
import { toAPIResponse } from "@/shared/utils/to-api-response.ts"
import type { GetAccessTokenAPI } from "@/@types/api.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

export const getAccessToken = (ctx: RouterGlobalContext<any, any>): GetAccessTokenAPI => {
    return async (oauth, options) => {
        const { success, tokens, headers, toResponse, ...error } = await getProviderTokens(ctx)(oauth, options)
        const status = toResponse().status

        return toAPIResponse<ReturnType<GetAccessTokenAPI>>({
            success,
            headers,
            ...error,
            accessToken: success ? tokens.accessToken : null,
            status,
        })
    }
}
