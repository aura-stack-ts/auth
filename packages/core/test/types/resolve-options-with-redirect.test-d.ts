import { describe, test, expectTypeOf } from "vitest"
import type {
    APIFunctionReturnData,
    InternalResolveOptionsWithRedirect as ResolveOptionsWithRedirect,
} from "@/@types/internal.ts"

describe("ResolveOptionsWithRedirect", () => {
    test("returns the no-redirect response for empty options", () => {
        expectTypeOf<ResolveOptionsWithRedirect<{}, APIFunctionReturnData>>().toEqualTypeOf<
            Extract<APIFunctionReturnData, { redirect: false }>
        >()
    })

    test("returns the no-redirect response for redirect false", () => {
        expectTypeOf<ResolveOptionsWithRedirect<{ redirect: false }, APIFunctionReturnData>>().toEqualTypeOf<
            Extract<APIFunctionReturnData, { redirect: false }>
        >()
    })

    test("returns the no-redirect response for redirect true", () => {
        expectTypeOf<ResolveOptionsWithRedirect<{ redirect: true }, APIFunctionReturnData>>().toEqualTypeOf<
            Extract<APIFunctionReturnData, { redirect: false }>
        >()
    })

    test("returns redirect responses for redirectTo", () => {
        expectTypeOf<ResolveOptionsWithRedirect<{ redirectTo: "/home" }, APIFunctionReturnData>>().toEqualTypeOf<
            void | Extract<APIFunctionReturnData, { redirect: true }> | Extract<APIFunctionReturnData, { success: false }>
        >()
    })

    test("returns the no-redirect response for redirect false and redirectTo", () => {
        expectTypeOf<ResolveOptionsWithRedirect<{ redirect: false; redirectTo: "/home" }, APIFunctionReturnData>>().toEqualTypeOf<
            Extract<APIFunctionReturnData, { redirect: false }>
        >()
    })

    test("returns redirect responses for redirect true and redirectTo", () => {
        expectTypeOf<ResolveOptionsWithRedirect<{ redirect: true; redirectTo: "/home" }, APIFunctionReturnData>>().toEqualTypeOf<
            void | Extract<APIFunctionReturnData, { redirect: true }> | Extract<APIFunctionReturnData, { success: false }>
        >()
    })
})
