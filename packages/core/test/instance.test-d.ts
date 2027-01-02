import { describe, expectTypeOf, test } from "vitest"
import { createAuth } from "@/createAuth.ts"
import { identitySchema, zod } from "@/identity/zod.ts"
import { arktype, identitySchema as identityArkType } from "@/identity/arktype.ts"
import { identitySchema as identityTypeBox, typebox } from "@/identity/typebox.ts"
import { identitySchema as identityValibot, valibot } from "@/identity/valibot.ts"
import type { TypedJWTPayload } from "@/@types/index.ts"
import type { InferSignUp, Wrap } from "@/@types/utility.ts"
import type { Session, User as DefaultUser } from "@/index.ts"
import type { InferSession, InferUser } from "@/identity/index.ts"
import type { GetSessionAPI, RefreshUserInfoAPI, SignUpAPI, UpdateSessionAPI } from "@/@types/api.ts"

describe("createAuth", () => {
    describe("with identities", () => {
        describe("with zod", () => {
            const auth = createAuth({
                identity: {
                    schema: identitySchema.extend({
                        role: zod.string(),
                        nickname: zod.string().optional(),
                    }),
                },
                signUp: {
                    schema: zod.object({
                        nickname: zod.string(),
                        email: zod.email(),
                        password: zod.string().min(8),
                    }),
                    onCreateUser: () => null,
                },
            })
            const { api } = auth
            type User = InferUser<typeof auth>
            type Identity = Wrap<DefaultUser & { role: string; nickname?: string }>

            test("Infer Types", () => {
                expectTypeOf<User>().toEqualTypeOf<Identity>()
                expectTypeOf<InferSession<typeof auth>>().toEqualTypeOf<Session<Identity>>()
                expectTypeOf<InferSignUp<typeof auth>>().toEqualTypeOf<{ nickname: string; email: string; password: string }>()
            })

            describe("api types", () => {
                test("api.getSession", () => {
                    expectTypeOf(api.getSession).toEqualTypeOf<GetSessionAPI<User>>()
                })

                test("api.updateSession", () => {
                    expectTypeOf(api.updateSession).toEqualTypeOf<UpdateSessionAPI<User>>()
                })

                test("api.refreshUserInfo", () => {
                    expectTypeOf(api.refreshUserInfo).toEqualTypeOf<RefreshUserInfoAPI<User>>()
                })

                test("api.signUp", () => {
                    expectTypeOf(api.signUp).toEqualTypeOf<SignUpAPI<{ nickname: string; email: string; password: string }>>()
                })
            })

            describe("jose types", () => {
                expectTypeOf<Parameters<typeof auth.jose.signJWS>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
                expectTypeOf<Parameters<typeof auth.jose.encryptJWE>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
                expectTypeOf<Parameters<typeof auth.jose.encodeJWT>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
            })
        })

        describe("with arktype", () => {
            const auth = createAuth({
                identity: {
                    schema: identityArkType.and({
                        role: "string",
                        nickname: "string?",
                    }),
                },
                signUp: {
                    schema: arktype.type({
                        nickname: "string",
                        email: "string.email",
                        password: "string",
                    }),
                    onCreateUser: () => null,
                },
            })
            const { api } = auth
            type User = InferUser<typeof auth>
            type Identity = Wrap<DefaultUser & { role: string; nickname?: string }>

            test("Infer Types", () => {
                expectTypeOf<User>().toEqualTypeOf<Identity>()
                expectTypeOf<InferSession<typeof auth>>().toEqualTypeOf<Session<Identity>>()
                expectTypeOf<InferSignUp<typeof auth>>().toEqualTypeOf<{ nickname: string; email: string; password: string }>()
            })

            describe("api types", () => {
                test("api.getSession", () => {
                    expectTypeOf(api.getSession).toEqualTypeOf<GetSessionAPI<User>>()
                })

                test("api.updateSession", () => {
                    expectTypeOf(api.updateSession).toEqualTypeOf<UpdateSessionAPI<User>>()
                })

                test("api.refreshUserInfo", () => {
                    expectTypeOf(api.refreshUserInfo).toEqualTypeOf<RefreshUserInfoAPI<User>>()
                })

                test("api.signUp", () => {
                    expectTypeOf(api.signUp).toEqualTypeOf<SignUpAPI<{ nickname: string; email: string; password: string }>>()
                })
            })

            describe("jose types", () => {
                expectTypeOf<Parameters<typeof auth.jose.signJWS>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
                expectTypeOf<Parameters<typeof auth.jose.encryptJWE>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
                expectTypeOf<Parameters<typeof auth.jose.encodeJWT>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
            })
        })

        describe("with valibot", () => {
            const auth = createAuth({
                identity: {
                    schema: valibot.object({
                        ...identityValibot.entries,
                        role: valibot.string(),
                        nickname: valibot.optional(valibot.string()),
                    }),
                },
                signUp: {
                    schema: valibot.object({
                        nickname: valibot.string(),
                        email: valibot.string(),
                        password: valibot.string(),
                    }),
                    onCreateUser: () => null,
                },
            })
            const { api } = auth
            type User = InferUser<typeof auth>
            type Identity = Wrap<DefaultUser & { role: string; nickname?: string }>

            test("Infer Types", () => {
                expectTypeOf<User>().toEqualTypeOf<Identity>()
                expectTypeOf<InferSession<typeof auth>>().toEqualTypeOf<Session<Identity>>()
                expectTypeOf<InferSignUp<typeof auth>>().toEqualTypeOf<{ nickname: string; email: string; password: string }>()
            })

            describe("api types", () => {
                test("api.getSession", () => {
                    expectTypeOf(api.getSession).toEqualTypeOf<GetSessionAPI<User>>()
                })

                test("api.updateSession", () => {
                    expectTypeOf(api.updateSession).toEqualTypeOf<UpdateSessionAPI<User>>()
                })

                test("api.refreshUserInfo", () => {
                    expectTypeOf(api.refreshUserInfo).toEqualTypeOf<RefreshUserInfoAPI<User>>()
                })

                test("api.signUp", () => {
                    expectTypeOf(api.signUp).toEqualTypeOf<SignUpAPI<{ nickname: string; email: string; password: string }>>()
                })
            })

            describe("jose types", () => {
                expectTypeOf<Parameters<typeof auth.jose.signJWS>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
                expectTypeOf<Parameters<typeof auth.jose.encryptJWE>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
                expectTypeOf<Parameters<typeof auth.jose.encodeJWT>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
            })
        })

        describe("with typebox", () => {
            const auth = createAuth({
                identity: {
                    schema: typebox.Object({
                        ...identityTypeBox.properties,
                        role: typebox.String(),
                        nickname: typebox.Optional(typebox.String()),
                    }),
                },
                signUp: {
                    schema: typebox.Object({
                        nickname: typebox.String(),
                        email: typebox.String(),
                        password: typebox.String(),
                    }),
                    onCreateUser: () => null,
                },
            })
            const { api } = auth
            type User = InferUser<typeof auth>
            type Identity = Wrap<DefaultUser & { role: typebox.TString; nickname: typebox.TOptional<typebox.TString> }>

            test("Infer Types", () => {
                expectTypeOf<User>().toEqualTypeOf<Identity>()
                expectTypeOf<InferSession<typeof auth>>().toEqualTypeOf<Session<Identity>>()
                expectTypeOf<InferSignUp<typeof auth>>().toEqualTypeOf<{}>()
            })

            describe("api types", () => {
                test("api.getSession", () => {
                    expectTypeOf(api.getSession).toEqualTypeOf<GetSessionAPI<User>>()
                })

                test("api.updateSession", () => {
                    expectTypeOf(api.updateSession).toEqualTypeOf<UpdateSessionAPI<User>>()
                })

                test("api.refreshUserInfo", () => {
                    expectTypeOf(api.refreshUserInfo).toEqualTypeOf<RefreshUserInfoAPI<User>>()
                })

                test("api.signUp", () => {
                    expectTypeOf(api.signUp).toEqualTypeOf<SignUpAPI<{}>>()
                })
            })

            describe("jose types", () => {
                expectTypeOf<Parameters<typeof auth.jose.signJWS>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
                expectTypeOf<Parameters<typeof auth.jose.encryptJWE>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
                expectTypeOf<Parameters<typeof auth.jose.encodeJWT>[0]>().toEqualTypeOf<TypedJWTPayload<Partial<User>>>()
            })
        })
    })
})
