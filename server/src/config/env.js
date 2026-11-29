import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/nestfinder'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  ADMIN_API_KEY: z.string().min(8).default('change-me-admin-key'),
  RATE_LIMIT_DISABLED: z.string().optional(),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid environment configuration:')
  parsed.error.issues.forEach((i) => console.error(` - ${i.path.join('.')}: ${i.message}`))
  process.exit(1)
}
export const env = parsed.data
export const clientOrigins = env.CLIENT_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
