import { validatePortableSkills } from '../commands/validators/validatePortableSkills'
import { verifyRulesOutput } from '../commands/verifyRulesOutput'

verifyRulesOutput()
  .then(validatePortableSkills)
  .then((ok) => {
    if (!ok) process.exit(1)
  })
  .catch((error: unknown) => {
    console.error(error)
    process.exit(1)
  })
