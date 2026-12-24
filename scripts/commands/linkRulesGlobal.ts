import { IDE_RULE_TARGETS } from '../lib/link/constants/IDE_RULE_TARGETS'
import { applyCapabilityLinks } from '../lib/machine/domains/capabilities/applyCapabilityLinks'
import { assertLinkSourcesExist } from '../lib/machine/domains/capabilities/assertLinkSourcesExist'
import { formatCapabilityApplyResult } from '../lib/machine/domains/capabilities/formatters/formatCapabilityApplyResult'
import { toRulesCapabilityTarget } from '../lib/machine/domains/capabilities/toRulesCapabilityTarget'

export const main = async () => {
  await assertLinkSourcesExist(IDE_RULE_TARGETS.flatMap(({ links }) => links))

  let linked = 0
  let skipped = 0

  for (const ruleTarget of IDE_RULE_TARGETS) {
    const result = await applyCapabilityLinks(
      toRulesCapabilityTarget(ruleTarget),
    )
    if (result.status === 'unavailable') {
      console.log(`- ${ruleTarget.ide.id}: skipped (not installed)`)
      skipped++
      continue
    }

    console.log(
      `+ ${ruleTarget.ide.id}: ${formatCapabilityApplyResult(result)}`,
    )
    linked++
  }

  console.log(
    `\nDone: rules linked to ${String(linked)} IDEs` +
      (skipped > 0 ? ` (${String(skipped)} skipped)` : ''),
  )
}
