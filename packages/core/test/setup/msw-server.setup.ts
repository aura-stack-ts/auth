import { afterAll, afterEach, beforeAll } from "vitest"
import { server } from "@test/mocks/server.ts"

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
