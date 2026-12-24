#!/usr/bin/env python3
"""Match a user prompt against the routing table and emit a skill directive.

Reads the UserPromptSubmit hook payload on stdin, writes hookSpecificOutput JSON
on stdout, or nothing when no route matches. Silence is the common case and
costs zero tokens.

Routing anchors on domain nouns rather than verbs. The user's imperative verbs
("mira", "haz", "dame") are too ambiguous to route on: "mira a ver si" means
investigate, "mira los mensajes de" means read comms. Nouns disambiguate.

Each lane fires at most once per session: repeating the same directive on every
matching prompt wastes tokens after the first injection. Fired lanes are
tracked in a per-session temp file; without a session_id the hook stays
stateless and fires every time.
"""

import json
import os
import re
import sys
import tempfile

# Prompts that only acknowledge or resume. Routing these wastes tokens, since
# the work was already established by an earlier turn.
CONTINUATION = re.compile(
    r"^\W*(s[ií]|ok|okay|vale|dale|venga|adelante|perfecto|genial|hecho|gracias|"
    r"sigue|continu[ae]|contin[uú]a|termina|acaba|hazlo|adelante con|"
    r"sí por favor|si por favor|haz lo que|yes|go ahead|continue)\b[\s\W]*$",
    re.I,
)

# Harness-generated payloads, not user intent.
MACHINE = re.compile(r"^\W*<(task-notification|system-reminder|local-command)", re.I)

# (name, directive, pattern). First match wins, so order is priority.
ROUTES = [
    (
        "handoff",
        "Session handoff. Load the handoff skill: write the checkpoint and the "
        "prompt for the next session from verified state.",
        r"(prompt para (la |una )?(siguiente|pr[oó]xima|nueva) sesi[oó]n|"
        r"(comenzar|empezar|abrir) una sesi[oó]n nueva)",
    ),
    (
        "backlog",
        "Backlog execution. Load the tadu-work skill and work the repository's tadu "
        "backlog; for a mere listing or priority question, answer with tadu list or "
        "tadu prime instead.",
        r"((sig|segu)(amos|imos) (cerrando|terminando|haciendo|con) ((las )?tareas (pendientes|de tadu)|(los )?tadus?\b)|"
        r"tareas (de tadu|pendientes).{0,60}\b(avanzar?|avancemos|termina(r|rlas|ndo)?|terminemos|"
        r"acaba(r|ndo)?|acabemos|cierra|cerremos|cerrando|todo lo posible|todas las que)\b|"
        r"(acabemos|terminemos|cerremos|haz) (todas )?las tareas|"
        r"(haz|hagamos|acaba|acabemos|termina|terminemos|cierra|cerremos) todo lo pendiente|"
        r"intentar terminarlas|tareas para las que me necesites)",
    ),
    (
        "recall",
        "Earlier decision or stored artifact. Retrieve it with atrium_context (the "
        "brain skill) before searching by hand or asking the user.",
        r"(nos comprometimos|d[oó]nde (guardamos|tenemos|pusimos|dejamos)\b|"
        r"qu[eé] (decidimos|acordamos|quedamos)\b|(propusimos|acordamos|decidimos) algo)",
    ),
    (
        "continuation",
        "Resuming earlier work. Load the project-continuation skill: recover state "
        "from git status, the active plan file, the tadu backlog, and any handoff document "
        "before acting. Do not ask the user to repeat context they already gave.",
        r"(siguiendo (la|el|nuestra)? ?(conversaci[oó]n|sesi[oó]n|hilo)|"
        r"de la sesi[oó]n anterior|"
        r"haz lo que falte|handoff\.md|"
        r"handoff.{0,20}(prosigue|contin[uú]a|sigue)|"
        r"(la )?(conversaci[oó]n|sesi[oó]n) anterior|se qued[oó] a medias|"
        r"esto se ha quedado a medias|donde lo dejamos|"
        r"lo que (falta|queda|falte) (por )?(hacer|terminar)|"
        r"termina (lo que|los pasos)|contin[uú]a (con|donde)|"
        r"la sesi[oó]n anterior se qued)",
    ),
    (
        "agent-config",
        "Agent-configuration work. Change the durable config (rules, CLAUDE.md, "
        "skills, memory), not just this session, and verify the change actually "
        "loads rather than assuming it does.",
        r"((actualiza|pon(lo|gas)?|a[ñn]ade) .{0,30}claude\.md|"
        r"claude\.md .{0,20}(actualiz|regla|global)|"
        r"esa regla (hazla|ponla) global|regla global|"
        r"convertir esto en una (regla|skill)|"
        r"(crea|haz|escribe) (una |un )?(regla|skill|hook)\b|"
        r"ponlo como regla|"
        r"(guarda|ingiere|ingerir|ingesta|ingestar) .{0,60}\bbrain\b|"
        r"\b(newsletters?|clip nuevo|posts? de twitter|contenido)\b.{0,60}"
        r"\b(ingerir|ingesta|ingestar|brain|twitter)\b|"
        r"\b(ingestar|ingerir) contenido\b)",
    ),
    (
        "plan",
        "Use superpowers:brainstorming, then superpowers:writing-plans. Do not "
        "start editing before the approach is agreed.",
        r"\b(hazme un plan|haz un plan|dame un plan|crea(r)? un plan|"
        r"dise[ñn]a(r)? (el|un) .{0,12}plan|necesito un plan|roadmap|"
        r"c[oó]mo lo (har[ií]as|enfocar[ií]as)|c[oó]mo podr[ií]a hacer|"
        r"antes de implementar|planifica|"
        r"repensar\w* .{0,30}(flujo|sistema|arquitectura)|"
        r"(flujo|sistema|arquitectura).{0,50}repensar\w*|"
        r"me gustar[ií]a (algo m[aá]s|m[aá]s que|que .{0,50}(fuera|hici[eé]ramos))|"
        r"prefiero que miremos c[oó]mo .{0,40}integrar|"
        r"para .{0,50}(poder ver|decidir qu[eé] hacer)|"
        r"en el futuro .{0,50}(campa[ñn]as|dejamos todo preparado))\b",
    ),
    (
        "invoice-ops",
        "Invoice and tax work. Load the invoice-quarter-close skill for the "
        "method, and verify amounts and status against the live source "
        "(the accounting SaaS, bank exports); never infer them from stale context.",
        r"\b(factura|facturas|trimestre|iva\b|irpf|movimientos|"
        r"ep[ií]grafe|hacienda|gastos? deducibles?|"
        r"modelo 30[03]|modelo 111|cierre trimestral)\b",
    ),
    (
        "contract-ops",
        "Contract production. Collect the missing facts before drafting, and "
        "confirm every date, place, fee and party against what the client sent.",
        r"((generador|generar|hacer|redacta\w*|terminar|falta) .{0,25}contratos?|"
        # "contrato a <place>" only. "contratos de datos" is a data contract,
        # "contratos para X" is too often software talk, and "migra los contratos
        # a <tool>" is a code task, so none of them routes here.
        r"\A(?!(?s:.*)\b(migr|convi?ert|refactori[zc])\w*)(?s:.*)\bcontratos? a \w+|"
        r"(el )?[uú]ltimo contrato|contratos? (listos|finales)|"
        r"contratos?\b.{0,80}\bmandarlos (a|al) \w+|"
        r"mandarlos (a|al) \w+.{0,80}\bcontratos?\b)",
    ),
    (
        "repo-modernization",
        "Repo modernization. Apply the baseline or migration deliberately, then "
        "run the project check and report what it says.",
        r"(busirocket/baseline|github\.com/busirocket/baseline|"
        r"cambia el proyecto a pnpm|migrar (el proyecto )?a pnpm|"
        r"baseline .{0,60}(estrict|endurec|actualiza|implementa|meter)|"
        r"(implementa|mete|meter|endurec\w*) .{0,40}baseline|"
        r"migrar a typescript ?7|typescript ?7\b)",
    ),
    (
        "traffic-client",
        "Use the brp-traffic-client skill: turn the captured traffic into a "
        "direct HTTP client instead of driving the browser.",
        # A browser tool counts only beside a word for the requests behind it:
        # tests driven by one are not traffic work.
        r"\b(\.har\b|\bhar\b|har file|copy as fetch|copy as curl|devtools network|"
        r"network tab|cdp\b|proxy capture|"
        r"(scrap\w*|http(?!s?:)|fetch|peticion(es)?|tr[aá]fico|traffic|requests?)\b"
        r".{0,60}\b(playwright|puppeteer)|"
        r"(playwright|puppeteer)\b.{0,60}"
        r"\b(scrap\w*|http(?!s?:)|fetch|peticion(es)?|tr[aá]fico|traffic|requests?))\b",
    ),
    (
        "loop",
        "Recurring-check request. Use the /loop skill to schedule the check on "
        "the asked interval instead of promising periodic updates that never "
        "fire.",
        # Added 2026-08-24 from router-audit evidence: prompts that ask for a
        # periodic check ("avisame cada 5m", "report cada 10m") fired no lane. Verb + interval noun keeps plain "cada X" mentions silent.
        r"\b(av[ií]sa\w*|reporta?\w*|tick|pon\w* un check|comprueb\w*|"
        r"monitoriz\w*|chequea\w*)\b"
        r".{0,40}\bcada\b ?(\d+ ?(m|min|mins|minutos?|h|horas?)\b|"
        r"minuto\b|rato\b|poco\b)",
    ),
    (
        "stakeholder-recap",
        "Stakeholder-comms context. Load the stakeholder-recap skill. Read the "
        "channel history first, cross-check claims against commits, and do not "
        "restate what was already sent.",
        r"\b(discord|slack)\b.{0,60}\b(recap|resumen|mensajes|dice|dijo|"
        r"responder|contestar|update)\b|"
        r"\b(recap|resumen)\b.{0,40}\b(discord|slack)\b",
    ),
    (
        "lovable-sync",
        "Lovable design sync. Load the lovable-sync skill: pull the latest "
        "Lovable state, map it against the real app, and wire or port without "
        "deleting working functionality.",
        r"(lovable.{0,60}implementar el dise[ñn]o|"
        r"(conversi[oó]n|paridad|migrando|migrar|sincronizar) .{0,40}lovable|"
        r"dise[ñn]o (de|en) lovable|"
        r"se vea .{0,30}en lovable|"
        r"lovable a (esta app|la app)\b)",
    ),
    (
        "debug",
        "Use the superpowers:systematic-debugging skill before proposing a fix. "
        "Reproduce first; do not guess at the cause.",
        r"\b(no funcionan?|no va\b|siguen? (sin|igual|fallando|rot[oa]s?)|fallan?|fallando|"
        r"est[aá]n? rot[oa]s?|se han? roto|(has|hemos|hab[eé]is|han) roto|se rompi[oó]|"
        r"se rompieron|crashe\w*|petad[oa]s?|se cuelgan?|"
        r"no cargan?|no aparecen?|no salen?|no me dejan?|dan? error|sale un error|"
        r"sale[n]? mal|aparece[n]? mal|"
        # Added 2026-08-18 from router-audit evidence: phrasings that fired no lane.
        r"tengo un problema|hay un problema|no reacciona|no inicia|"
        r"no est[aá]n? .{0,20}(linkead\w*|vinculad\w*|asociad\w*)|"
        r"no (soy|somos|es) (capaz|capaces)|\berror(?:es)?\b|"
        r"el ci .{0,20}falla|tarda much[oí]simo|"
        # The trailing \b never matched the inflected forms these stems appear in
        # ("colgado", "bloqueada"), so this branch had been dead since it was written.
        r"se queda (lag\w*|colgad\w*|pillad\w*|bloquead\w*|congelad\w*))\b",
    ),
    (
        "environment-ops",
        "Environment/host work. Confirm which host and environment you are on "
        "before changing anything, and never touch production without saying so.",
        r"((conectate|conéctate|conecta) .{0,20}(ssh|servidor)|"
        r"acceso ssh|por ssh\b|"
        r"(monta\w*|montes|levanta\w*) .{0,30}(docker|kubernetes|k8s|dev local)|"
        r"funcione? en local con (orbstack|docker)|"
        r"\bvps\b|desbloquea\w* .{0,30}ips?\b)",
    ),
    (
        "release",
        "Use the brp-release skill: collect commits since the last tag, pick the "
        "semver bump, update changelog, gate on a green check, then tag.",
        # A bare "changelog" is not release intent: every real prompt sampled on
        # 2026-11-10 meant a stakeholder recap or reading a vendor's changelog.
        r"\b(changelog\b.{0,30}\b(release|tag)|(release|tag)\b.{0,30}\bchangelog|"
        r"release notes|haz(me)? (un|el) release|"
        r"sube la versi[oó]n|bump|semver|taggea|crea (el|un) tag)\b",
    ),
    (
        "docs",
        "Use the brp-docs skill: write for a future reader who lacks this "
        "session's context.",
        r"\b(readme|documenta(ci[oó]n)?|\badr\b|architecture decision|"
        r"escribe (los|las) docs|documenta esto)\b",
    ),
    (
        "frontend",
        "Use the frontend-design skill. Match the existing design system; check "
        "the rendered result rather than assuming the markup is right.",
        # "se ve mal" used to sit in the debug lane, which won the race and sent every
        # visual complaint to systematic-debugging instead of the design skill.
        r"\b(tailwind|\bcss\b|layout|responsive|se ve[n]? (mal|raro|feo|fatal)|"
        r"dise[ñn]o .{0,30}(horrible|anticuado|feo|raro)|"
        r"monitores?.{0,80}(feo|fe[ií]sim\w*|horrible|anticuado|bonito)|"
        r"el dise[ñn]o|la interfaz|\bui\b|landing|maquet\w*|en m[oó]vil|"
        r"navegaci[oó]n|chips?|"
        r"scroll|padding|margin|z-index)\b",
    ),
    (
        "mail",
        "Mailbox pass. Load the mail-triage skill when this means checking several "
        "messages for pending actions; for one named thread, read only that thread.",
        r"(\b(mira|revisa|lee|repasa)\b.{0,30}\b(los )?correos\b|"
        r"correos y (cosas|dem[aá]s|notificaciones|candidaturas))",
    ),
    (
        "orca",
        "Orca operation. Load the orca-cli skill before driving Orca runs, workers, "
        "terminals, bots or its browser.",
        r"(\borca\b.{0,40}\b(bots?|robots?|workers?|run|terminal(es)?|orchestration|agentes?)\b|"
        r"orchestration check|ciclo de workers|\bjobhunter\b)",
    ),
    (
        "prose",
        "Reader-facing text. Load the prose-quality skill for the draft and keep the "
        "owner's voice and facts.",
        r"(hay que escribir(le)? a|redacta|creemos el mensaje|escrib(e|ir)(le)? (un )?(correo|mensaje)|"
        r"reporte mensual|(hagamos|haz) (un|el) informe|un informe para|la presentaci[oó]n para)",
    ),
    (
        "continuation",
        "Resuming earlier work. Load the project-continuation skill: recover state "
        "from git status, the active plan file, the tadu backlog, and any handoff document "
        "before acting. Do not ask the user to repeat context they already gave.",
        # Generic resume prefix, last so any domain lane above keeps priority.
        r"^\W*(sig|segu)(amos|imos) (con|limpiando)\b",
    ),
]


def instance_patterns():
    """Read extra patterns per lane from the private skills directory.

    Names of people, clients, servers and tools belong to one installation, so
    they live in `$AGENTS_INSTANCE_SKILLS_DIR/router-patterns.json` as
    `{"<lane>": "<regular expression>"}` and never in this file. A missing file
    or a broken entry adds nothing: routing must not fail on it.
    """
    directory = os.environ.get("AGENTS_INSTANCE_SKILLS_DIR")
    if not directory:
        return {}
    try:
        with open(os.path.join(directory, "router-patterns.json")) as fh:
            entries = json.load(fh).items()
    except (OSError, ValueError, AttributeError):
        return {}
    patterns = {}
    for lane, pattern in entries:
        try:
            patterns[lane] = re.compile(pattern, re.I)
        except (re.error, TypeError):
            continue
    return patterns


INSTANCE = instance_patterns()
COMPILED = [(name, directive, re.compile(pat, re.I)) for name, directive, pat in ROUTES]

# Several asks in one message: the tail reliably gets dropped.
MULTI_VERB = re.compile(
    r"\b(revisa|mira|arregla|haz|hazme|crea|a[ñn]ade|implementa|pon|dame|busca|"
    r"comprueba|prueba|actualiza|cambia|mueve|borra|documenta|sube|genera|"
    r"termina|conecta|descarga|instala|configura|sincroniza|limpia)\b",
    re.I,
)


def session_state_path(session_id):
    safe = re.sub(r"[^A-Za-z0-9_-]", "", str(session_id))
    if not safe:
        return None
    return os.path.join(tempfile.gettempdir(), f"claude-skill-router-{safe}")


def read_fired_lanes(state_path):
    try:
        with open(state_path) as fh:
            return set(fh.read().split())
    except OSError:
        return set()


def record_fired_lane(state_path, lane):
    try:
        with open(state_path, "a") as fh:
            fh.write(lane + "\n")
    except OSError:
        pass


def build_context(prompt, fired_lanes):
    if MACHINE.match(prompt) or CONTINUATION.match(prompt.strip()):
        return None, None

    lane = None
    notes = []
    for name, directive, pattern in COMPILED:
        extra = INSTANCE.get(name)
        if pattern.search(prompt) or (extra and extra.search(prompt)):
            if name not in fired_lanes:
                lane = name
                notes.append(directive)
            break

    if len(set(m.lower() for m in MULTI_VERB.findall(prompt))) >= 3:
        notes.append(
            "This prompt contains several separate asks. Track them as tasks and "
            "confirm every one is done before finishing."
        )

    return lane, " ".join(notes) if notes else None


def main():
    try:
        payload = json.load(sys.stdin)
    except Exception:
        return
    prompt = payload.get("prompt") or ""
    if not prompt.strip():
        return

    state_path = session_state_path(payload.get("session_id") or "")
    fired_lanes = read_fired_lanes(state_path) if state_path else set()
    lane, context = build_context(prompt, fired_lanes)
    if not context:
        return
    if lane and state_path:
        record_fired_lane(state_path, lane)

    json.dump(
        {
            "hookSpecificOutput": {
                "hookEventName": "UserPromptSubmit",
                "additionalContext": context,
            }
        },
        sys.stdout,
    )


if __name__ == "__main__":
    main()
