import type { Session, User } from "@/@types/session.ts"
import type { createAuthInstance } from "@/config/router.ts"
import type { Awaitable, ClientOptions, Prettify } from "@aura-stack/router/types"
import type { BuiltInOAuthProvider, CredentialsPayload, DeepPartial, LiteralUnion, OAuthTokenPayload } from "@/@types/index.ts"
import type {
    ClientActionReturn,
    APIFunctionReturnData,
    InternalUpdateSessionReturnData,
    InternalResolveOptionsWithRedirect as ResolveOptionsWithRedirect,
} from "@/@types/internal.ts"

/**
 * HTTP route handlers exposed by the auth instance (`GET`, `POST`, `PATCH`, `ALL`) for mounting on your app router.
 */
export type AuthClient = ReturnType<typeof createAuthInstance>["handlers"]

/**
 * Options for {@link createAuthClient} (browser HTTP client). Extends the router client with an optional `baseURL`
 * when the client runs outside the browser (e.g. server-side fetch to your app origin).
 */
export type AuthClientOptions = Prettify<
    Omit<ClientOptions, "baseURL"> & {
        /**
         * The base URL of the application
         *
         * @example
         * baseURL: "https://app.com"
         */
        baseURL?: string
        /**
         * List of trusted origins allowed for redirection to prevent open redirect attacks.
         * Use this option when your application redirects users to external domains.
         *
         * @remarks
         * By default, the origin of the `baseURL` option is automatically trusted.
         *
         * @example
         * trustedOrigins: ["https://adminapp.com", "https://bankapp.com"]
         */
        trustedOrigins?: string[]
        /**
         * Global fallback redirect destination used when a target redirect URL is untrusted or invalid.
         * Can be overridden per call via `createAuthClient` methods using the `fallbackRedirectTo` option.
         *
         * @default "/"
         * @example
         * fallbackRedirectTo: "/home"
         */
        fallbackRedirectTo?: string
        /**
         * Custom redirect handler for client-side navigation. Overrides the default
         * `window.location.assign` behavior.
         *
         * @param to - The target URL or path for the redirect.
         * @example
         * redirect: (to) => {
         *   customRouter.push(to);
         * }
         */
        redirect?: (to: string) => Awaitable<void>
    }
>

export interface OptionsWithRedirectTo {
    /**
     * Optional `redirect` flag used by `createAuthClient` to control client-side navigation behavior.
     *
     * By default, navigation is performed with `location.assign()`.
     * When set to `false`, the API returns `redirectURL` so the caller can handle navigation manually.
     * @default `true`
     * @example
     * redirect: true
     */
    redirect?: boolean
    /**
     * Optional destination after a successful action.
     *
     * Supports relative paths and absolute URLs. The value is validated against `trustedOrigins`
     * to ensure redirects are allowed.
     * @example
     * redirectTo: "/dashboard"
     * redirectTo: "https://example.com/dashboard"
     */
    redirectTo?: string
    /**
     * Fallback redirect destination used when a target redirect URL is untrusted or invalid.
     * Overrides the global `fallbackRedirectTo` option configured in `createAuth`.
     *
     * @default "/"
     * @example
     * fallbackRedirectTo: "/dashboard"
     */
    fallbackRedirectTo?: string
}

export type SignIn = <Options extends OptionsWithRedirectTo>(
    oauth: LiteralUnion<BuiltInOAuthProvider>,
    options?: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type GetSessionClient<DefaultUser extends User = User> = () => Promise<Session<DefaultUser> | null>

export type SignInCredentialsClient = <
    Options extends OptionsWithRedirectTo & {
        /**
         * Credentials payload validated by the configured `credentials.authorize` function.
         * @example
         * {
         *   username: "johndoe",
         *   password: "1234567890"
         * }
         */
        payload: CredentialsPayload
    },
>(
    options: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type SignOutClient = <Options extends OptionsWithRedirectTo>(
    options?: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

/** Client-side `updateSession` options: partial session payload plus optional redirect behavior. */
export interface UpdateSessionOptions<DefaultUser extends User = User> extends OptionsWithRedirectTo {
    /** Partial session data to merge into the current session. */
    session: DeepPartial<Session<DefaultUser>>
}

/** Client-side `updateSession` return type. */
export type UpdateSessionReturn<
    Options extends UpdateSessionOptions<DefaultUser>,
    DefaultUser extends User = User,
> = Options extends {
    redirect: false
}
    ? Extract<ClientActionReturn<InternalUpdateSessionReturnData<DefaultUser>>, { redirect: false }>
    : Options extends { redirectTo: any }
      ? void
      : Extract<ClientActionReturn<InternalUpdateSessionReturnData<DefaultUser>>, { redirect: false }>

export type UpdateSessionClient<DefaultUser extends User = User> = <
    Options extends OptionsWithRedirectTo & {
        /** Partial session data to merge into the current session. */
        session: DeepPartial<Session<DefaultUser>>
    },
>(
    options: Options
) => Promise<UpdateSessionReturn<Options, DefaultUser>>

export type SignUpClient<SignUpPayload extends Record<string, any> = Record<string, any>> = <
    Options extends OptionsWithRedirectTo & {
        payload: SignUpPayload
    },
>(
    options: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type GetProviderTokensClient = (
    oauth: LiteralUnion<BuiltInOAuthProvider>
) => Promise<ClientActionReturn<{ success: true; tokens: OAuthTokenPayload } | { success: false; tokens: null }>>

export type GetAccessTokenClient = (oauth: LiteralUnion<BuiltInOAuthProvider>) => Promise<string | null>

export type RefreshUserInfoClient<DefaultUser extends User = User> = (
    oauth: LiteralUnion<BuiltInOAuthProvider>
) => Promise<Session<DefaultUser> | null>

export type RevokeTokenClient = (oauth: LiteralUnion<BuiltInOAuthProvider>) => Promise<boolean>

export type DisconnectProviderClient = (oauth: LiteralUnion<BuiltInOAuthProvider>) => Promise<boolean>

export type IsProviderConnectedClient = (oauth: LiteralUnion<BuiltInOAuthProvider>) => Promise<boolean>

export type SendVerificationEmailClient = <Options extends OptionsWithRedirectTo>(
    email: string,
    options?: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type VerifyEmailClient = <Options extends OptionsWithRedirectTo>(
    token: string,
    options?: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type ForgotPasswordClient = <Options extends OptionsWithRedirectTo>(
    email: string,
    options?: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type ResetPasswordClient = <
    Options extends OptionsWithRedirectTo & {
        payload: {
            token: string
            newPassword: string
        }
    },
>(
    options: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type ChangePasswordClient = <
    Options extends OptionsWithRedirectTo & {
        payload: {
            currentPassword: string
            newPassword: string
        }
    },
>(
    options: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type ChangeEmailClient = <
    Options extends OptionsWithRedirectTo & {
        payload: {
            currentPassword: string
            newEmail: string
        }
    },
>(
    options: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type VerifyEmailChangeClient = <
    Options extends OptionsWithRedirectTo & {
        payload: {
            token: string
        }
    },
>(
    options: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type CancelEmailChangeClient = <
    Options extends OptionsWithRedirectTo & {
        payload?: {
            token: string
        }
    },
>(
    options: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type SendMagicLinkClient = <Options extends OptionsWithRedirectTo>(
    email: string,
    options: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>

export type VerifyMagicLinkClient = <Options extends OptionsWithRedirectTo>(
    email: string,
    options: Options
) => Promise<ResolveOptionsWithRedirect<Options, ClientActionReturn<APIFunctionReturnData>>>
