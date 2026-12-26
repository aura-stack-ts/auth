/**
 * Next.js App Router integration types for the helpers returned by `createAuth` from `@aura-stack/next`.
 *
 * These conditional types describe return values when `redirect()` is used (which never returns in Next.js).
 */
import type { zod } from "@aura-stack/react/identity/zod"
import type {
    Prettify,
    SignInAPIOptions,
    SignInAPIReturn,
    SignInCredentialsAPIOptions,
    SignInCredentialsAPIReturn,
    SignOutAPIOptions,
    SignOutAPIReturn,
    UpdateSessionAPIOptions,
    UpdateSessionAPIReturn,
    User,
    SignUpAPIOptions,
    SignUpAPIReturn,
    RefreshUserInfoAPIOptions,
    RevokeTokenAPIOptions,
    RevokeTokenAPIReturn,
    DisconnectProviderAPIOptions,
    ProviderConnectedAPIOptions,
    LiteralUnion,
    BuiltInOAuthProvider,
    DisconnectProviderAPIReturn,
    ProviderConnectedAPIReturn,
    RefreshUserInfoAPIReturn,
    SchemaTypes,
    Wrap,
    RemoveIndexSignature,
    InferSchema,
    GetSessionAPIOptions,
    Session,
    SendVerificationEmailAPIOptions,
    SendVerificationEmailAPIReturn,
    VerifyEmailAPIOptions,
    VerifyEmailAPIReturn,
    ForgotPasswordAPIOptions,
    ForgotPasswordAPIReturn,
    ResetPasswordAPIOptions,
    ResetPasswordAPIReturn,
    ChangePasswordAPIOptions,
    ChangePasswordAPIReturn,
    ChangeEmailAPIOptions,
    ChangeEmailAPIReturn,
    VerifyEmailChangeAPIOptions,
    VerifyEmailChangeAPIReturn,
    CancelEmailChangeAPIOptions,
    CancelEmailChangeAPIReturn,
    SendMagicLinkAPIOptions,
    SendMagicLinkAPIReturn,
    VerifyMagicLinkAPIOptions,
    VerifyMagicLinkAPIReturn,
    ResolveAPIOptionsWithRedirect,
    GetProviderTokensAPIOptions,
    GetProviderTokensAPIReturn,
    AccessTokenAPIOptions,
    AccessTokenAPIReturn,
} from "@aura-stack/react/types"

/**
 * Return type for the Next.js server `api.signIn` helper (see `packages/next/src/lib/api.ts`).
 * When `Options` includes `redirect: true`, the helper calls `redirect()` and the type is `never` because execution does not continue.
 */
export type NextSignInReturn<Options extends SignInAPIOptions> = ResolveAPIOptionsWithRedirect<Options, SignInAPIReturn, never>

/**
 * Return type for the Next.js server `api.signInCredentials` helper.
 * Same `never` rule as {@link NextSignInReturn} when a server redirect is triggered via options.
 */
export type NextSignInCredentials<Options extends SignInCredentialsAPIOptions> = ResolveAPIOptionsWithRedirect<
    Options,
    SignInCredentialsAPIReturn,
    never
>

export type NextUpdateSessionOptions<DefaultUser extends User = User> = Prettify<
    Omit<UpdateSessionAPIOptions<DefaultUser>, "headers"> & { headers?: HeadersInit }
>

/**
 * Return type for the Next.js server `api.updateSession` helper.
 */
export type NextUpdateSessionReturn<
    Options extends NextUpdateSessionOptions<DefaultUser>,
    DefaultUser extends User = User,
> = ResolveAPIOptionsWithRedirect<Options, UpdateSessionAPIReturn<DefaultUser>, never>

/**
 * Return type for the Next.js server `api.signOut` helper.
 * When `Options` includes a `redirectTo` string and the core API performs a redirect response, Next’s `redirect()` is invoked and the type is `never`.
 */
export type NextSignOutReturn<Options extends SignOutAPIOptions> = ResolveAPIOptionsWithRedirect<Options, SignOutAPIReturn, never>

/**
 * Return type for the Next.js server `api.signUp` helper.
 * Same `never` rule as {@link NextSignInReturn} when a server redirect is triggered via options.
 */
export type NextSignUpReturn<Options extends SignUpAPIOptions> = ResolveAPIOptionsWithRedirect<Options, SignUpAPIReturn, never>

export type NextSendVerificationEmailReturn<Options extends SendVerificationEmailAPIOptions> = ResolveAPIOptionsWithRedirect<
    Options,
    SendVerificationEmailAPIReturn,
    never
>

export type NextVerifyEmailReturn<Options extends VerifyEmailAPIOptions> = ResolveAPIOptionsWithRedirect<
    Options,
    VerifyEmailAPIReturn,
    never
>

export type NextForgotPasswordReturn<Options extends ForgotPasswordAPIOptions> = ResolveAPIOptionsWithRedirect<
    Options,
    ForgotPasswordAPIReturn,
    never
>

export type NextResetPasswordReturn<Options extends ResetPasswordAPIOptions> = ResolveAPIOptionsWithRedirect<
    Options,
    ResetPasswordAPIReturn,
    never
>

export type NextChangePasswordReturn<Options extends ChangePasswordAPIOptions> = ResolveAPIOptionsWithRedirect<
    Options,
    ChangePasswordAPIReturn,
    never
>

export type NextChangeEmailReturn<Options extends ChangeEmailAPIOptions> = ResolveAPIOptionsWithRedirect<
    Options,
    ChangeEmailAPIReturn,
    never
>

export type NextVerifyEmailChangeReturn<Options extends VerifyEmailChangeAPIOptions> = ResolveAPIOptionsWithRedirect<
    Options,
    VerifyEmailChangeAPIReturn,
    never
>

export type NextCancelEmailChangeReturn<Options extends CancelEmailChangeAPIOptions> = ResolveAPIOptionsWithRedirect<
    Options,
    CancelEmailChangeAPIReturn,
    never
>

export type NextSendMagicLinkReturn<Options extends SendMagicLinkAPIOptions> = ResolveAPIOptionsWithRedirect<
    Options,
    SendMagicLinkAPIReturn,
    never
>

export type NextVerifyMagicLinkReturn<Options extends VerifyMagicLinkAPIOptions> = ResolveAPIOptionsWithRedirect<
    Options,
    VerifyMagicLinkAPIReturn,
    never
>

export interface NextAPI<DefaultUser extends User = User, SignUpSchema extends SchemaTypes = zod.ZodObject<any>> {
    /**
     * Retrieves the current session data from the server-side.
     *
     * @param options - Options for the API call, including headers to verify `session_token` cookie.
     * @returns An object containing session data see {@link User}
     */
    getSession: (options?: GetSessionAPIOptions) => Promise<Session<DefaultUser> | null>
    /**
     * Initiates the sign-in flow on the server-side. By default the redirect is automatic, but it can be
     * disabled by setting the `redirect` option to `false`. When redirect is disabled, the API returns the
     * `signInURL` in the response for the client to handle the redirect manually.
     *
     * @param oauth - The OAuth provider to use for sign-in (e.g., "github", "gitlab", "bitbucket").
     * @param options - Optional parameters for the sign-in process, including headers and redirect behavior.
     * @returns The object returned by the API call {@link SignInAPIReturn}
     * @example
     * const response = await api.signIn("github", {
     *   redirectTo: "/dashboard",
     * })
     */
    signIn: <Options extends SignInAPIOptions>(
        provider: LiteralUnion<BuiltInOAuthProvider>,
        options?: Options
    ) => Promise<NextSignInReturn<Options>>
    /**
     * Signs in a user using credentials (`username` and `password`) on the server-side. The credentials must
     * be verified by the `authorize` function provided in the `credentials` configuration option.
     *
     * @param options - Options for the API call, including the credentials payload, headers, and redirect behavior.
     * @returns The object returned by the API call {@link SignInCredentialsAPIReturn}
     * @example
     * const response = await api.signInCredentials({
     *   payload: {
     *     username: "johndoe",
     *     password: "1234567890"
     *   },
     *   redirectTo: "/dashboard",
     * })
     */
    signInCredentials: <Options extends SignInCredentialsAPIOptions>(options: Options) => Promise<NextSignInCredentials<Options>>
    /**
     * Updates the current session on the server-side. It allows partial updates to the session object, such as
     * modifying user fields or extending the session expiry. It implements CSRF Protection by default, for
     * server-side calls it only verifies and validates the CSRF Token, it also provides Double-Submit
     * Cookie protection by requiring the `session_token` cookie to be included in the request headers.
     *
     * @param options - Options for the API call, including the session updates, headers, redirect behavior, and CSRF check bypass.
     * @returns The object returned by the API call {@link UpdateSessionAPIReturn}
     * @example
     * const response = await api.updateSession({
     *   session: {
     *     user: {
     *       name: "John Doe",
     *       email: "john.doe@example.com"
     *     }
     *   },
     *   redirectTo: "/dashboard",
     * })
     */
    updateSession: <Options extends NextUpdateSessionOptions<DefaultUser>>(
        options: Options
    ) => Promise<NextUpdateSessionReturn<Options, DefaultUser>>
    /**
     * Retrieves the OAuth provider tokens for the current session on the server-side. It allows access to the
     * provider's access and refresh tokens, which can be used for making authenticated requests to the provider's API.
     *
     * @params options - Options for the API call, including headers to verify `session_token` cookie.
     * @returns The object returned by the API call {@link GetProviderTokensAPIReturn}
     * @example
     * const response = await api.getProviderTokens("github")
     */
    getProviderTokens: (
        oauth: LiteralUnion<BuiltInOAuthProvider>,
        options?: GetProviderTokensAPIOptions
    ) => Promise<GetProviderTokensAPIReturn>
    /**
     * Retrieves the access token for a specific OAuth provider on the server-side.
     * It implements CSRF Protection by default, for server-side calls it only verifies and validates the CSRF Token,
     * it also provides Double-Submit Cookie protection by requiring the `session_token` cookie to be included in
     * the request headers.
     *
     * > **NOTE**: This method is based on `getProviderTokens` and it's recommended for simple use cases where only the
     * access token is needed. For more advanced scenarios, consider using `getProviderTokens` directly.
     *
     * @params oauth - The OAuth provider for which to retrieve the access token (e.g., "github", "gitlab", "bitbucket").
     * @params options - Options for the API call, including headers and request object.
     * @example
     * const { success, accessToken } = await api.getAccessToken("github")
     */
    getAccessToken: (oauth: LiteralUnion<BuiltInOAuthProvider>, options?: AccessTokenAPIOptions) => Promise<AccessTokenAPIReturn>
    /**
     * Signs out the current session on the server-side. It implements CSRF Protection by default, for
     * server-side calls it only verifies and validates the CSRF Token, it also provides Double-Submit
     * Cookie protection by requiring the `session_token` cookie to be included in the request headers.
     *
     * @param options - Options for the API call, including headers, redirect behavior, and CSRF check bypass.
     * @returns The object returned by the API call {@link SignOutAPIReturn}
     * @example
     * const response = await api.signOut({
     *   redirectTo: "/goodbye",
     * })
     */
    signOut: <Options extends SignOutAPIOptions>(options?: Partial<Options>) => Promise<NextSignOutReturn<Options>>
    /**
     * Signs up a new user on the server-side. It requires a `payload` with the necessary information for
     * user creation and a callback function configured in `signUp.onCreateUser` to handle the actual user
     * creation logic.
     *
     * @param options - Options for the API call, including the sign-up payload, headers, and redirect behavior.
     * @returns The object returned by the API call {@link SignUpAPIReturn}
     * @example
     * const response = await api.signUp({
     *   payload: {
     *     name: "John",
     *     email: "john.doe@example.com",
     *     password: "1234567890"
     *   },
     *   redirectTo: "/dashboard",
     * })
     */
    signUp: <Options extends SignUpAPIOptions<Wrap<RemoveIndexSignature<InferSchema<SignUpSchema>>>>>(
        options: Options
    ) => Promise<NextSignUpReturn<Options>>
    /**
     * Refreshes user information from the OAuth provider on the server-side. It retrieves the latest
     * user information from the provider and updates the session accordingly.
     *
     * @param oauth - The OAuth provider to refresh user information from (e.g., "github", "gitlab", "bitbucket").
     * @param options - Optional parameters for the refresh operation, including headers.
     * @returns The object returned by the API call {@link RefreshUserInfoAPIReturn}
     * @example
     * const response = await api.refreshUserInfo("github")
     */
    refreshUserInfo: <Options extends RefreshUserInfoAPIOptions>(
        oauth: LiteralUnion<BuiltInOAuthProvider>,
        options?: Options
    ) => Promise<RefreshUserInfoAPIReturn<DefaultUser>>
    /**
     * Revokes the OAuth provider token on the server-side. It invalidates the access token for the specified
     * provider.
     *
     * @param oauth - The OAuth provider to revoke the token for (e.g., "github", "gitlab", "bitbucket").
     * @param options - Optional parameters for the revoke operation, including headers.
     * @returns The object returned by the API call {@link RevokeTokenAPIReturn}
     * @example
     * const response = await api.revokeToken("github")
     */
    revokeToken: <Options extends RevokeTokenAPIOptions>(
        oauth: LiteralUnion<BuiltInOAuthProvider>,
        options?: Options
    ) => Promise<RevokeTokenAPIReturn>
    /**
     * Disconnects the OAuth provider on the server-side. It revokes the access token and removes the provider
     * connection from the user's session.
     *
     * @param oauth - The OAuth provider to disconnect (e.g., "github", "gitlab", "bitbucket").
     * @param options - Optional parameters for the disconnect operation, including headers.
     * @returns The object returned by the API call {@link DisconnectProviderAPIReturn}
     * @example
     * const response = await api.disconnectProvider("github")
     */
    disconnectProvider: <Options extends DisconnectProviderAPIOptions>(
        oauth: LiteralUnion<BuiltInOAuthProvider>,
        options?: Options
    ) => Promise<DisconnectProviderAPIReturn>
    /**
     * Checks if the OAuth provider is connected on the server-side. It returns a boolean indicating whether
     * the user has an active connection with the specified provider.
     *
     * @param oauth - The OAuth provider to check connection status for (e.g., "github", "gitlab", "bitbucket").
     * @param options - Optional parameters for the check operation, including headers.
     * @returns The object returned by the API call {@link ProviderConnectedAPIReturn}
     * @example
     * const { connected } = await api.isProviderConnected("github")
     */
    isProviderConnected: <Options extends ProviderConnectedAPIOptions>(
        oauth: LiteralUnion<BuiltInOAuthProvider>,
        options?: Options
    ) => Promise<ProviderConnectedAPIReturn>
    /**
     * Sends an email verification link from a server context. The current Next.js
     * request headers are forwarded, and response cookies are synchronized with
     * the Next.js cookie store. A successful response with a redirect URL invokes
     * Next.js `redirect()`.
     *
     * @param email - Email address to verify.
     * @param options - Optional request and redirect options.
     * @returns The core API result, or `never` when the call redirects.
     * @example
     * await api.sendVerificationEmail("user@example.com", { redirectTo: "/verify-sent" })
     */
    sendVerificationEmail: <Options extends SendVerificationEmailAPIOptions = SendVerificationEmailAPIOptions>(
        email: string,
        options?: Options
    ) => Promise<NextSendVerificationEmailReturn<Options>>
    /**
     * Verifies an email address using its verification token. Response cookies
     * are synchronized with the Next.js cookie store, and a successful response
     * with a redirect URL invokes Next.js `redirect()`.
     *
     * @param token - Verification token received by email.
     * @param options - Optional request and redirect options.
     * @returns The core API result, or `never` when the call redirects.
     * @example
     * await api.verifyEmail("verification-token", { redirectTo: "/verified" })
     */
    verifyEmail: <Options extends VerifyEmailAPIOptions = VerifyEmailAPIOptions>(
        token: string,
        options?: Options
    ) => Promise<NextVerifyEmailReturn<Options>>
    /**
     * Sends a password-reset email from a server context. Response cookies are
     * synchronized with the Next.js cookie store, and a successful response with
     * a redirect URL invokes Next.js `redirect()`.
     *
     * @param email - Email address associated with the account.
     * @param options - Optional request and redirect options.
     * @returns The core API result, or `never` when the call redirects.
     * @example
     * await api.forgotPassword("user@example.com", { redirectTo: "/check-email" })
     */
    forgotPassword: <Options extends ForgotPasswordAPIOptions = ForgotPasswordAPIOptions>(
        email: string,
        options?: Options
    ) => Promise<NextForgotPasswordReturn<Options>>
    /**
     * Resets a user's password using a valid reset token. Response cookies are
     * synchronized with the Next.js cookie store, and a successful response with
     * a redirect URL invokes Next.js `redirect()`.
     *
     * @param options - Reset token, new password, and optional request/redirect settings.
     * @returns The core API result, or `never` when the call redirects.
     * @example
     * await api.resetPassword({
     *   payload: { token: "reset-token", newPassword: "new-password" },
     *   redirectTo: "/sign-in",
     * })
     */
    resetPassword: <Options extends ResetPasswordAPIOptions>(options: Options) => Promise<NextResetPasswordReturn<Options>>
    /**
     * Changes the password for the currently authenticated user. Response cookies
     * are synchronized with the Next.js cookie store, and a successful response
     * with a redirect URL invokes Next.js `redirect()`.
     *
     * @param options - Current/new password payload and optional request/redirect settings.
     * @returns The core API result, or `never` when the call redirects.
     * @example
     * await api.changePassword({
     *   payload: { currentPassword: "current-password", newPassword: "new-password" },
     *   redirectTo: "/settings",
     * })
     */
    changePassword: <Options extends ChangePasswordAPIOptions>(options: Options) => Promise<NextChangePasswordReturn<Options>>
    /**
     * Requests an email-address change for the currently authenticated user.
     * Response cookies are synchronized with the Next.js cookie store, and a
     * successful response with a redirect URL invokes Next.js `redirect()`.
     *
     * @param options - Current password/new email payload and optional request/redirect settings.
     * @returns The core API result, or `never` when the call redirects.
     * @example
     * await api.changeEmail({
     *   payload: { currentPassword: "current-password", newEmail: "new@example.com" },
     *   redirectTo: "/settings",
     * })
     */
    changeEmail: <Options extends ChangeEmailAPIOptions>(options: Options) => Promise<NextChangeEmailReturn<Options>>
    /**
     * Verifies an email-address change using its verification token. Response
     * cookies are synchronized with the Next.js cookie store, and a successful
     * response with a redirect URL invokes Next.js `redirect()`.
     *
     * @param options - Verification token and optional request/redirect settings.
     * @returns The core API result, or `never` when the call redirects.
     * @example
     * await api.verifyEmailChange({
     *   payload: { token: "email-change-token" },
     *   redirectTo: "/settings",
     * })
     */
    verifyEmailChange: <Options extends VerifyEmailChangeAPIOptions>(
        options: Options
    ) => Promise<NextVerifyEmailChangeReturn<Options>>
    /**
     * Cancels a pending email-address change, either with an email cancellation
     * token or for the authenticated user. Response cookies are synchronized with
     * the Next.js cookie store, and a successful response with a redirect URL
     * invokes Next.js `redirect()`.
     *
     * @param options - Optional cancellation token and request/redirect settings.
     * @returns The core API result, or `never` when the call redirects.
     * @example
     * await api.cancelEmailChange({ headers: await headers() })
     */
    cancelEmailChange: <Options extends CancelEmailChangeAPIOptions>(
        options: Options
    ) => Promise<NextCancelEmailChangeReturn<Options>>
    /**
     * Sends a passwordless sign-in link to an email address. Response cookies are
     * synchronized with the Next.js cookie store, and a successful response with
     * a redirect URL invokes Next.js `redirect()`.
     *
     * @param email - Email address to receive the magic link.
     * @param options - Optional request and redirect options.
     * @returns The core API result, or `never` when the call redirects.
     * @example
     * await api.sendMagicLink("user@example.com", { redirectTo: "/check-email" })
     */
    sendMagicLink: <Options extends SendMagicLinkAPIOptions>(
        email: string,
        options?: Options
    ) => Promise<NextSendMagicLinkReturn<Options>>
    /**
     * Verifies a magic-link token and signs in the user. Session cookies are
     * synchronized with the Next.js cookie store, and a successful response with
     * a redirect URL invokes Next.js `redirect()`.
     *
     * @param token - Magic-link token received by email.
     * @param options - Optional request and redirect options.
     * @returns The core API result, or `never` when the call redirects.
     * @example
     * await api.verifyMagicLink("magic-link-token", { redirectTo: "/" })
     */
    verifyMagicLink: <Options extends VerifyMagicLinkAPIOptions>(
        token: string,
        options?: Options
    ) => Promise<NextVerifyMagicLinkReturn<Options>>
}
