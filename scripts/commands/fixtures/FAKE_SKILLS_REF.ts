/** Accepts each directory whose SKILL.md says it is valid, as skills-ref does. */
export const FAKE_SKILLS_REF = `
[ "$1" = --help ] && exit 0
command=$1
shift
for skill; do
  grep -q '^valid$' "$skill/SKILL.md" || { echo "invalid $skill" >&2; exit 1; }
  echo "$command $skill"
done`
