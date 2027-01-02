import type { DeepPartial } from "@/@types/utility.ts"
import type { CredentialsPayload } from "@/@types/config.ts"
import type { LiteralUnion, RequestHeaders } from "@aura-stack/router/types"
import type { OAuthTokenPayload, Session, User } from "@/@types/session.ts"
import type {
    APIFunctionReturnData,
    AuthActionAPIReturn,
    InternalUpdateSessionReturnData,
    RequiredKeys,
} from "@/@types/internal.ts"
import type { BuiltInOAuthProvider } from "@/@types/oauth.ts"

export type { InternalResolveOptionsWithRedirect as ResolveAPIOptionsWithRedirect } from "@/@types/internal.ts"

export interface APIOptionsWithRedirectTo {
    /**
     * Optional redirect strategy for server/programmatic API functions.
     *
     * - `true`: The response includes a `Location` header.
     * - `false`: the API returns redirect data (`signInURL` or `redirectURL`) for custom handling.
     *
     * Defaults are action-specific; see each API option type.
     * @experimental
     */
    redirect?: boolean
    /**
     * Optional destination after a successful action.
     *
     * Validation includes:
     * - same-origin checks using the URL derived from `request`/`headers` and configured base URL
     * - `trustedOrigins` checks from auth configuration
     * @experimental
     * @example
     * // with `request`
     * const response = await api.signIn("github", {
     *   redirectTo: "/dashboard",
     *   request: await getRequest(),
     * })
     *
     * // with `baseURL`
     * const { api: { signIn } } = await createAuth({
     *   oauth: ["github"],
     *   baseURL: "https://example.com"
     * })
     *
     * const response = await signIn("github", {
     *   redirectTo: "https://example.com/dashboard",
     * })
     */
    redirectTo?: string
    /**
     * Fallback redirect destination used when a target redirect URL is untrusted or invalid.
     * Overrides the global `fallbackRedirectTo` option configured in `createAuth`.
     *
     * @default "/"
     */
    fallbackRedirectTo?: string
}

export interface APIOptionsWithRequest {
    /**
     * Optional `Request` object, useful for constructing the incoming URL on the server side.
     * This option is required when the `redirectTo` option is defined, to ensure the `redirectTo`
     * URL is same-origin or included in the `trustedOrigins` configuration option.
     */
    request?: Request
    /**
     * Optional `HeadersInit` object, useful for constructing the incoming URL from proxy headers
     * such as `X-Forwarded-Host` and `X-Forwarded-Proto` when the auth instance is behind a proxy
     * or load balancer, or when the URL is built from headers instead of the `Request` object.
     * This option requires enabling the `trustedProxyHeaders` option in the global configuration.
     */
    headers?: HeadersInit | RequestHeaders
}

export interface APIOptionsWithSkipCSRFCheck {
    /**
     * Optional `skipCSRFCheck` flag to bypass the Double-Submit Cookie validation.
     *
     * The CSRF token is still required and validated to preserve request integrity.
     * Use this only for trusted server-side flows.
     * @default `false`
     * @deprecated Use `doubleSubmitToken` to provide the CSRF token explicitly instead of skipping the check.
     */
    skipCSRFCheck?: boolean
    /**
     * Optional token used to perform Double-Submit Cookie validation.
     *
     * By default, server-side API functions skip the Double-Submit Cookie validation
     * because they execute in a trusted server environment where the CSRF token is
     * not directly available. Providing this value enables the same Double-Submit
     * Cookie validation performed by the HTTP endpoints.
     *
     * Other CSRF protections remain enabled regardless of whether this option is
     * provided.
     *
     * @example
     * api.signOut({
     *   doubleSubmitToken: "csrf-token-value",
     * })
     */
    doubleSubmitToken?: string
}

export type GetSessionAPI<DefaultUser extends User = User> = (options: {
    headers: HeadersInit | RequestHeaders
}) => Promise<AuthActionAPIReturn<{ success: true; session: Session<DefaultUser> } | { success: false; session: null }>>

export type SignInAPI = (
    oauthId: LiteralUnion<BuiltInOAuthProvider>,
    options?: APIOptionsWithRequest & APIOptionsWithRedirectTo
) => Promise<
    AuthActionAPIReturn<
        /** redirect: true & redirectTo: string */
        | { success: true; redirect: true; signInURL: string }
        | { success: true; redirect: true; signInURL: null }
        /** redirect: false & redirectTo: string */
        | { success: true; redirect: false; signInURL: string }
        /** redirect: false & redirectTo: null | undefined (not set) */
        | { success: false; redirect: false; signInURL: null }
    >
>

export type SignInCredentialsAPI = (
    options: {
        /**
         * Credentials payload validated by the configured `credentials.authorize` function.
         * @example
         * {
         *   username: "johndoe",
         *   password: "1234567890"
         * }
         */
        payload: CredentialsPayload
    } & APIOptionsWithRequest &
        APIOptionsWithRedirectTo &
        APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type SignOutAPI = (
    options: RequiredKeys<APIOptionsWithRequest, "headers"> & APIOptionsWithRedirectTo & APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type UpdateSessionAPI<DefaultUser extends User = User> = (
    options: {
        /**
         * Partial session payload used to update the current session.
         * @see Session
         * @example
         * session: {
         *   user: {
         *     name: "John Doe",
         *     email: "john.doe@example.com"
         *   }
         * }
         */
        session: DeepPartial<Session<DefaultUser>>
    } & RequiredKeys<APIOptionsWithRequest, "headers"> &
        APIOptionsWithRedirectTo &
        APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<InternalUpdateSessionReturnData<DefaultUser>>>

export type SignUpAPI<Payload extends Record<string, any> = Record<string, any>> = (
    options: {
        payload: Payload
    } & APIOptionsWithRequest &
        APIOptionsWithRedirectTo &
        APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type GetProviderTokensAPI = (
    oauthId: LiteralUnion<BuiltInOAuthProvider>,
    options?: Pick<APIOptionsWithRequest, "headers" | "request">
) => Promise<AuthActionAPIReturn<{ success: true; tokens: OAuthTokenPayload } | { success: false; tokens: null }>>

export type GetAccessTokenAPI = (
    oauthId: LiteralUnion<BuiltInOAuthProvider>,
    options?: Pick<APIOptionsWithRequest, "headers" | "request">
) => Promise<AuthActionAPIReturn<{ success: true; accessToken: string } | { success: false; accessToken: null }>>

export type RefreshUserInfoAPI<DefaultUser extends User = User> = (
    oauthId: LiteralUnion<BuiltInOAuthProvider>,
    options?: APIOptionsWithRequest & APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<{ success: true; session: Session<DefaultUser> } | { success: false; session: null }>>

export type RevokeTokenAPI = (
    oauthId: LiteralUnion<BuiltInOAuthProvider>,
    options?: APIOptionsWithRequest & APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<{ success: true } | { success: false }>>

export type DisconnectProviderAPI = (
    oauthId: LiteralUnion<BuiltInOAuthProvider>,
    options?: APIOptionsWithRequest & APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<{ success: true } | { success: false }>>

export type IsProviderConnectedAPI = (
    oauthId: LiteralUnion<BuiltInOAuthProvider>,
    options?: APIOptionsWithRequest
) => Promise<AuthActionAPIReturn<{ success: true; connected: boolean } | { success: false; connected: false }>>

export type SendVerificationEmailAPI = (
    email: string,
    options?: APIOptionsWithRequest & APIOptionsWithRedirectTo & APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type VerifyEmailAPI = (
    token: string,
    options?: APIOptionsWithRequest & APIOptionsWithRedirectTo
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type ForgotPasswordAPI = (
    email: string,
    options?: APIOptionsWithRequest & APIOptionsWithRedirectTo
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type ResetPasswordAPI = (
    options: {
        payload: {
            token: string
            newPassword: string
        }
    } & APIOptionsWithRequest &
        APIOptionsWithRedirectTo
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type ChangePasswordAPI = (
    options: {
        payload: {
            currentPassword: string
            newPassword: string
        }
    } & APIOptionsWithRequest &
        APIOptionsWithRedirectTo &
        APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type ChangeEmailAPI = (
    options: {
        payload: {
            currentPassword: string
            newEmail: string
        }
    } & APIOptionsWithRequest &
        APIOptionsWithRedirectTo &
        APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type VerifyEmailChangeAPI = (
    options: {
        payload: {
            token: string
        }
    } & APIOptionsWithRequest &
        APIOptionsWithRedirectTo &
        APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type CancelEmailChangeAPI = (
    options: APIOptionsWithRequest & APIOptionsWithRedirectTo & APIOptionsWithSkipCSRFCheck & { payload?: { token: string } }
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type SendMagicLinkAPI = (
    email: string,
    options?: APIOptionsWithRequest & APIOptionsWithRedirectTo & APIOptionsWithSkipCSRFCheck
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type VerifyMagicLinkAPI = (
    token: string,
    options?: APIOptionsWithRequest & APIOptionsWithRedirectTo
) => Promise<AuthActionAPIReturn<APIFunctionReturnData>>

export type OAuthCallbackAPI = (
    options: {
        payload: {
            oauthId: LiteralUnion<BuiltInOAuthProvider>
            state: string
            code: string
        }
    } & APIOptionsWithRequest
) => Promise<AuthActionAPIReturn<{ success: true } | { success: false }>>
