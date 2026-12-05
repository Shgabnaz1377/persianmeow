import { mergeConfig, defineConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// `vitest run` tests PersianMeow; `vitest run --mode begociao` tests Bego Ciao (same config function, same app id).
export default defineConfig((env) =>
  mergeConfig(viteConfig(env), {
    test: {
      include: ['tests/**/*.test.ts'],
      environment: 'node',
      // Some tests build every lesson of the course (Bego Ciao has A1 to C2): 5 s was too tight on a laptop.
      testTimeout: 30_000,
    },
  }),
)
