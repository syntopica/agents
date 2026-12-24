import { verifyRulesOutput } from '../commands/verifyRulesOutput'

verifyRulesOutput().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
