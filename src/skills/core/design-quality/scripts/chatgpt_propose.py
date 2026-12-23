#!/usr/bin/env python3
"""Run one propose pass in ChatGPT's web UI through Orca's embedded browser.

Opens a new chat in an Orca browser profile signed in to ChatGPT (the
`CHATGPT_ORCA_PROFILE` profile id, else Orca's default profile), attaches
any screenshots or documents, sends prompt.md, waits for the answer to
finish, then writes critique.md (the answer), mockup-<n>.png and chat-url.txt
into the run directory. With no attachments it is a plain question, which is
how a second opinion is asked.

    python3 chatgpt_propose.py <run-dir> [<attachment> ...]

Measured 2026-10-15 against chatgpt.com with the Spanish UI: the composer is
`.ProseMirror`, the send button is `aria-label=Enviar`, the stop button carries
"Detener", generated images have alt "Imagen generada <n>" and are blob: URLs,
and the answer text follows "ChatGPT dijo:" in the last turn.
"""

import atexit
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

# Image rounds with several mockups ran past 20 minutes on 2026-11-04, and a
# five-mockup round still had four to draw at 35 minutes on 2026-12-09, so the
# limit scales with the work: CHATGPT_TIMEOUT_S overrides it per run.
TIMEOUT_S = int(os.environ.get("CHATGPT_TIMEOUT_S", "3600"))
POLL_S = 5
# Images keep arriving after the stop button goes away (2026-10-15: a run saved
# no mockups because it read the page between image steps), so a reply is
# settled only when the generated-image count holds for this many polls.
SETTLED_POLLS = 4
IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".webp"}
# The composer holds four file inputs since 2026-12-03 (image-only single,
# image/video, image multiple, any file); only the generic one attaches a chip.
FILE_INPUT = "input[type=file][multiple]:not([accept])"
# Only a rendered stop button counts: since 2026-12-07 the floating-chat panel keeps a
# hidden "Detener" button in the DOM after the answer ends, and matching it kept a
# finished run polling until its timeout.
BUSY = (
    'String([...document.querySelectorAll("button[aria-label*=Detener], [data-testid=stop-button]")]'
    '.some(b => b.getClientRects().length > 0))'
)
# The rating button is drawn under an answer only once it has ended (2026-12-16: absent
# for the whole 7-minute run of a 6 Pro search answer, present in the first poll after
# it). It ends the wait even if a stop control stays on screen, which had kept a
# finished 6 Pro run polling for 40 minutes (2026-12-13).
ANSWERED = (
    'String([...([...document.querySelectorAll("[data-content-search-turn-key]")].at(-1)'
    '?.querySelectorAll("button[aria-label^=Valorar]") ?? [])].length > 0)'
)
# The user's attachments: alt "Archivo adjunto del usuario" until 2026-12, then
# the uploaded file's name with a .webp extension (2026-12-14: a run counted
# 0 of 3 sent screenshots although all three were in the message).
IS_ATTACHMENT = '(i => i.alt === "Archivo adjunto del usuario" || /\\.(webp|png|jpe?g)$/i.test(i.alt))'
# Distinct generated images (blob URLs), leaving out the user's attachments.
IMAGE_SRCS = (
    'JSON.stringify([...new Set([...document.querySelectorAll("img")]'
    '.filter(i => i.naturalWidth > 300 && i.src.startsWith("blob:")'
    f' && !{IS_ATTACHMENT}(i)).map(i => i.src))])'
)
# Images delivered as file cards ("Vexa-Halcon.png") instead of inline ones: only
# the preview panel holds the pixels, as a data URL (2026-12-22, when the run
# reported one mockup, a blank background, and the three real ones were cards).
CARD_LABEL = "Abrir vista previa de "
CARD_NAMES = (
    'JSON.stringify([...new Set([...([...document.querySelectorAll('
    '"[data-content-search-turn-key]")].at(-1)?.querySelectorAll('
    f"'button[aria-label^=\"{CARD_LABEL}\"]') ?? [])]"
    f'.map(b => b.getAttribute("aria-label").slice({len(CARD_LABEL)}))'
    '.filter(n => /\\.(png|jpe?g|webp)$/i.test(n)))])'
)
CARD_IMAGE = '[...document.images].find(i => i.alt === "Vista previa de imagen" && i.src.startsWith("data:"))'
CARD_CLOSE = 'document.querySelector(\'button[aria-label="Cerrar visualizador"]\')'
CHAT_END = 'document.querySelector(\'button[aria-label="Ir al final"]\')'
SENT_ATTACHMENTS = f'String([...document.querySelectorAll("img")].filter({IS_ATTACHMENT}).length)'
# Sent automatically when the first reply is image-only (two of three on
# 2026-10-15), so the critique arrives without a manual --followup.
FOLLOW_UP = (
    "Escribe ahora, en texto, la crítica completa que acompaña a las maquetas: "
    "el cambio de enfoque, los problemas numerados con lo que se ve en cada "
    "captura, las referencias de otros productos con su adaptación y las "
    "funcionalidades nuevas. No generes más imágenes."
)
# ChatGPT can end a turn on a plan with a literal "end_turn=false" line and no
# images ("Ahora genero ... los cinco mockups", 2026-10-19); nothing more comes
# until it is told to go on, so this is sent at most CONTINUE_TRIES times.
STALLED = "end_turn=false"
CONTINUE = "Continúa: genera ahora las imágenes que has anunciado, en esta misma respuesta."
CONTINUE_TRIES = 2
# Clicks the remove button of a chip showing "Error al cargar" and returns its
# label, or "none" when every attachment uploaded.
FAILED_CHIP = (
    "(() => { const e = [...document.querySelectorAll('*')].find(x =>"
    " x.childElementCount === 0 && x.textContent.trim() === 'Error al cargar');"
    " for (let p = e; p; p = p.parentElement) {"
    " const b = p.querySelector('button[aria-label^=Quitar]');"
    " if (b) { const l = b.getAttribute('aria-label'); b.click(); return l } }"
    " return 'none' })()"
)


# A new chat starts on the account's "Predeterminado" entry, which was 6.2 Sol
# on 2026-12-21 while GPT-6.3 Astra sat unused in the picker, and "El más
# reciente" is a 6.2 alias too. So every run picks the highest "GPT-<version>"
# entry the menu offers, the first listed on a tie: a new version is used the
# day it appears, with no name to update.
PICKER = 'button[aria-label="Seleccionar modelo de ChatGPT"]'
# The picker opens on pointer events, not on a bare click().
PRESS = '["pointerdown","mousedown","pointerup","mouseup","click"].forEach(t => e.dispatchEvent(new PointerEvent(t, {bubbles: true})))'
# Returns the chosen entry's text after pressing it, or the menu texts when none
# parses. Strictly greater keeps the first listed entry of a version.
NEWEST = (
    "let e = null, best = [-1, -1];"
    " for (const r of RADIOS) { const m = r.innerText.trim().match(/^GPT-(\\d+)(?:\\.(\\d+))?\\b/);"
    " if (!m) continue; const v = [+m[1], +(m[2] || 0)];"
    " if (v[0] > best[0] || (v[0] === best[0] && v[1] > best[1])) { e = r; best = v } }"
    " if (!e) return JSON.stringify(RADIOS.map(r => r.innerText.trim()));"
    f" {PRESS}; return e.innerText.trim()"
)


def orca(*args: str) -> dict:
    out = subprocess.run(
        ["orca", *args, "--json"], capture_output=True, text=True, timeout=120
    )
    data = json.loads(out.stdout or "{}")
    if not data.get("ok"):
        raise RuntimeError(
            f"orca {args[0]} failed: {out.stdout[:400]} {out.stderr[:400]}"
        )
    return data["result"]


def upload(page: str, path: str) -> None:
    """Attach one file. Orca cuts the command at spaces, quoted or not, so such a path goes through a link."""
    if any(c.isspace() for c in path):
        # The page reads the file after the command returns, so the link lives until exit.
        link_dir = tempfile.mkdtemp(dir="/tmp")
        atexit.register(shutil.rmtree, link_dir)
        link = Path(link_dir) / "_".join(Path(path).name.split())
        link.symlink_to(path)
        path = str(link)
    orca("exec", "--page", page, "--command", f"upload {FILE_INPUT} {path}")


def js(page: str, expression: str) -> str:
    return orca("eval", "--page", page, "--expression", expression)["result"]


def wait_for(page: str, expression: str, what: str, limit_s: int) -> None:
    deadline = time.time() + limit_s
    while js(page, expression) != "true":
        if time.time() > deadline:
            raise TimeoutError(f"timed out waiting for {what}")
        time.sleep(POLL_S)


def select_model(page: str) -> None:
    """Pick the newest GPT model the ChatGPT picker offers, and fail loudly when none parses."""
    wait_for(page, f"String(!!document.querySelector({json.dumps(PICKER)}))", "the model picker", 60)
    js(page, f"(() => {{ const e = document.querySelector({json.dumps(PICKER)}); {PRESS}; return 'ok' }})()")
    radios = "[...document.querySelectorAll('[role=menuitemradio]')]"
    wait_for(page, f"String({radios}.length > 0)", "the model menu", 30)
    model = js(page, f"(() => {{ {NEWEST.replace('RADIOS', radios)} }})()")
    if not model.startswith("GPT-"):
        raise RuntimeError(f"no GPT-<version> entry in the ChatGPT model menu: {model}")
    time.sleep(1)
    orca("exec", "--page", page, "--command", "press Escape")
    label = js(page, f"document.querySelector({json.dumps(PICKER)}).innerText")
    if not label.startswith(model.removeprefix("GPT-")):
        raise RuntimeError(f"the picker shows {label!r} after choosing {model!r}; nothing was sent")
    print(json.dumps({"model": label}), flush=True)


def main() -> None:
    run_dir = Path(sys.argv[1]).resolve()
    if sys.argv[2:3] == ["--followup"]:
        # Ask more in an open chat, e.g. the written critique after an image-only reply.
        send_and_wait(sys.argv[3], Path(sys.argv[4]).read_text())
        nudge_stalled(sys.argv[3])
        collect(run_dir, sys.argv[3])
        return
    if sys.argv[2:3] == ["--followup-images"]:
        # A follow-up that carries new screenshots (the next design round in the
        # same chat): upload each one, then send the message.
        page, message = sys.argv[3], Path(sys.argv[4]).read_text()
        for n, shot in enumerate([str(Path(p).resolve()) for p in sys.argv[5:]], start=1):
            upload(page, shot)
            wait_for(
                page,
                f'String(document.querySelectorAll("button[aria-label^=Quitar]").length >= {n})',
                f"attachment {n}",
                120,
            )
        time.sleep(POLL_S * 2)
        send_and_wait(page, message)
        nudge_stalled(page)
        collect(run_dir, page)
        return
    if sys.argv[2:3] == ["--collect"]:
        # Re-read an answered chat still open in Orca (its browserPageId) without resending.
        collect(run_dir, sys.argv[3])
        return
    shots = [str(Path(p).resolve()) for p in sys.argv[2:]]
    if not (run_dir / "prompt.md").is_file():
        sys.exit(
            "usage: chatgpt_propose.py <run-dir> [<attachment> ...] (needs <run-dir>/prompt.md) | <run-dir> --collect <page-id> | <run-dir> --followup <page-id> <message.md> | <run-dir> --followup-images <page-id> <message.md> <screenshot.png> [...]"
        )
    prompt = (run_dir / "prompt.md").read_text()

    # The `default` profile lost its ChatGPT login on 2026-10-18; the session
    # now lives in the `pxpotion` profile, so the profile is chosen per run.
    profile = os.environ.get("CHATGPT_ORCA_PROFILE")
    create = ["tab", "create", "--url", "https://chatgpt.com/"]
    page = orca(*create, *(["--profile", profile] if profile else []))["browserPageId"]
    # Saved before anything can time out, so a killed run can still be collected
    # or continued with --collect / --followup (2026-11-04).
    (run_dir / "page-id.txt").write_text(page + "\n")
    print(json.dumps({"page": page}), flush=True)
    wait_for(
        page, 'String(!!document.querySelector(".ProseMirror"))', "the composer", 60
    )
    select_model(page)

    # One file per upload: a multi-file upload attaches only the first. Count the
    # chips rather than match names, since ChatGPT renames a repeat "name(1).png".
    for n, shot in enumerate(shots, start=1):
        upload(page, shot)
        wait_for(
            page,
            f'String(document.querySelectorAll("button[aria-label^=Quitar]").length >= {n})',
            f"attachment {n}",
            120,
        )
    # An upload can fail after its chip appears ("Error al cargar", seen
    # 2026-10-15), which leaves Enviar disabled. Remove the failed chip and
    # upload that file again.
    for _attempt in range(3):
        time.sleep(POLL_S)
        failed = js(page, FAILED_CHIP)
        if failed == "none":
            break
        shot = next(s for s in shots if "_".join(Path(s).stem.split()) in failed)
        upload(page, shot)
    else:
        raise RuntimeError("an attachment kept failing to upload")

    send_and_wait(page, prompt, run_dir)
    # Every chip can be present and the sent message still carry one image:
    # four runs started together on 2026-10-26 each delivered 1 of 2-6
    # screenshots, and ChatGPT critiqued screens it never saw. Count what the
    # sent message holds rather than trust the composer.
    # Documents show no image in the message, so only screenshots are counted.
    images = [s for s in shots if Path(s).suffix.lower() in IMAGE_SUFFIXES]
    sent = int(js(page, SENT_ATTACHMENTS))
    if sent < len(images):
        raise RuntimeError(
            f"the message carried {sent} of {len(images)} screenshots; rerun alone, not beside"
            f" another run. The answer can still be saved: --collect {page}"
        )
    nudge_stalled(page)
    # The follow-up asks for the critique of mockups, so a text-only question
    # (a second opinion with no screenshots) never gets it.
    if images and len(read_answer(page)) < 200:
        send_and_wait(page, FOLLOW_UP)
    collect(run_dir, page)


def send_and_wait(page: str, text: str, run_dir: Path | None = None) -> None:
    # A tab Orca had put to sleep reloads on first use, and the composer mounts
    # late: a --followup died on `undefined.focus` (2026-12-16).
    wait_for(
        page, 'String(!!document.querySelector(".ProseMirror"))', "the composer", 60
    )
    # The composer is the last ProseMirror: an answer's "Escritura" canvas is one too
    # and comes first, so querySelector typed a follow-up into it (2026-10-19).
    composer = "[...document.querySelectorAll('.ProseMirror')].at(-1)"
    check = (
        "const squash = s => s.replace(/\\s+/g, '');"
        f" return squash(e.innerText) === squash({json.dumps(text)}) ? 'ok' : 'mismatch ' + e.innerText.length"
    )
    # ChatGPT restores an unsent draft into a new chat's composer, and these runs
    # never clear it: on 2026-11-06 a fresh chat opened with 28,260 characters of
    # five earlier prompts (two clients' briefs among them), and every run had
    # been sending the whole pile. Empty it first, then check it holds only `text`.
    fill = (
        f"(() => {{ const e = {composer}; e.focus();"
        " document.execCommand('selectAll'); document.execCommand('delete');"
        f" document.execCommand('insertText', false, {json.dumps(text)}); {check} }})()"
    )
    reread = f"(() => {{ const e = {composer}; {check} }})()"
    filled = js(page, fill)
    # A --followup into an answered chat read a false mismatch on 3 of 3 first
    # fills (2026-12-15): ProseMirror had not settled, and a moment later the
    # composer held exactly the message. Re-read, then fill once more, before
    # giving up.
    for retry in (reread, fill, reread):
        if filled == "ok":
            break
        print(f"composer check: {filled}; retrying", file=sys.stderr)
        time.sleep(1)
        filled = js(page, retry)
    if filled != "ok":
        raise RuntimeError(f"the composer does not hold only the prompt ({filled}); nothing was sent")
    wait_for(
        page,
        'String(!!document.querySelector("button[aria-label=Enviar]:not([disabled])"))',
        "the send button",
        120,
    )
    js(
        page,
        '(() => { document.querySelector("button[aria-label=Enviar]").click(); return "ok" })()',
    )
    wait_for(
        page,
        BUSY,
        "the answer to start (if the URL is still chatgpt.com/, the prompt was never sent)",
        60,
    )
    # Saved now, not at the end: if the Orca tab dies mid-answer (seen
    # 2026-10-15), the chat can still be reopened and read with --collect.
    if run_dir is not None:
        (run_dir / "chat-url.txt").write_text(js(page, "location.href") + "\n")
    # Finished means a rated answer or no stop button, and the same image count,
    # for SETTLED_POLLS polls in a row; image tools pause between steps.
    deadline = time.time() + TIMEOUT_S
    stable, last = 0, -1
    while stable < SETTLED_POLLS:
        if time.time() > deadline:
            raise TimeoutError("timed out waiting for the answer to settle")
        time.sleep(POLL_S)
        count = len(json.loads(js(page, IMAGE_SRCS)))
        writing = js(page, ANSWERED) != "true" and js(page, BUSY) == "true"
        stable = 0 if writing or count != last else stable + 1
        last = count


def nudge_stalled(page: str) -> None:
    """Tell ChatGPT to go on while its last turn stopped at a plan."""
    for _attempt in range(CONTINUE_TRIES):
        if STALLED not in read_answer(page):
            return
        send_and_wait(page, CONTINUE)


def read_answer(page: str) -> str:
    """The text of the last ChatGPT turn."""
    turn = js(
        page,
        '(() => { const t = [...document.querySelectorAll("[data-content-search-turn-key]")].pop();'
        ' return t ? t.innerText : "" })()',
    )
    # An image-only reply has no "ChatGPT dijo:" turn; the last turn is then
    # the user's own prompt, which was saved as the critique on 2026-11-28.
    answer = turn.split("ChatGPT dijo:", 1)[1].strip() if "ChatGPT dijo:" in turn else ""
    # Any answer in the last turn is the reply; a short one (a second opinion
    # in two lines) fell through to the page text below and came back with the
    # composer's suggestions and the model menu appended (2026-12-20).
    if answer:
        return answer
    # The answer turn can lack the turn-key attribute (seen 2026-10-15); the
    # page text after the last "ChatGPT dijo:" still holds it, but only when
    # that label comes after the last user turn.
    return js(
        page,
        '(() => { const t = document.body.innerText; const i = t.lastIndexOf("ChatGPT dijo:");'
        ' const u = t.lastIndexOf("Tú dijiste:");'
        ' const e = t.lastIndexOf("ChatGPT puede cometer errores");'
        ' return i < 0 || i < u ? "" : t.slice(i + 13, e > i ? e : undefined).trim() })()',
    )


def settle(page: str) -> None:
    """Wait until the chat stops growing: a tab left idle renders its turns again
    one by one, and on 2026-12-22 a collect read the first answer as the last."""
    size, same = "", 0
    deadline = time.time() + 60
    while same < 2 and time.time() < deadline:
        time.sleep(POLL_S)
        now = js(page, "String(document.body.innerText.length)")
        size, same = now, same + 1 if now == size else 0


def collect_cards(run_dir: Path, page: str) -> list[str]:
    """Save every image the last reply delivered as a file card, by its name."""
    saved = []
    for name in json.loads(js(page, CARD_NAMES)):
        # The panel keeps the previous image until it is closed.
        js(page, f'{CARD_CLOSE}?.click(); "ok"')
        wait_for(page, f"String(!({CARD_IMAGE}))", "the preview to close", 30)
        label = json.dumps(CARD_LABEL + name)
        card = (
            '[...document.querySelectorAll("button")]'
            f'.findLast(b => b.getAttribute("aria-label") === {label})'
        )
        # Closing a preview can leave the chat scrolled up, and ChatGPT unmounts
        # turns that are off screen: the second of four cards was gone and its
        # click failed on undefined (2026-12-23).
        js(page, f'{CHAT_END}?.click(); "ok"')
        wait_for(page, f"String(!!({card}))", f"the card of {name}", 30)
        js(page, f'{card}.click(); "ok"')
        wait_for(page, f"String(!!({CARD_IMAGE}))", f"the preview of {name}", 60)
        data_url = js(page, f"({CARD_IMAGE}).src")
        target = run_dir / Path(name).name
        target.write_bytes(base64.b64decode(data_url.split(",", 1)[1]))
        saved.append(target.name)
    js(page, f'{CARD_CLOSE}?.click(); "ok"')
    return saved


def collect(run_dir: Path, page: str) -> None:
    settle(page)
    url = js(page, "location.href")
    answer = read_answer(page)
    if len(answer) < 200:
        print(
            "warning: the reply is under 200 characters; if a critique was"
            " expected, ask for it with --followup",
            file=sys.stderr,
        )
    (run_dir / "critique.md").write_text(answer + "\n")
    (run_dir / "chat-url.txt").write_text(url + "\n")

    # Several images land in one carousel where only the first carries the
    # "Imagen generada" alt (seen 2026-10-15), so collect every distinct blob
    # image that is not the user's own attachment.
    srcs = json.loads(js(page, IMAGE_SRCS))
    count = len(srcs)
    for n, src in enumerate(srcs):
        data_url = js(
            page,
            f"(async () => {{ const b = await (await fetch({json.dumps(src)})).blob();"
            f" return await new Promise(r => {{ const f = new FileReader();"
            f" f.onload = () => r(f.result); f.readAsDataURL(b) }}) }})()",
        )
        (run_dir / f"mockup-{n + 1}.png").write_bytes(
            base64.b64decode(data_url.split(",", 1)[1])
        )
    # A previous round with more images leaves mockup-(count+1).. behind, and
    # on 2026-11-26 those stale files were read as this round's answer. Rename
    # them rather than delete, so nothing generated earlier is lost.
    for old in run_dir.glob("mockup-*.png"):
        suffix = old.stem.split("-", 1)[1]
        if suffix.isdigit() and int(suffix) > count:
            old.rename(old.with_name(f"stale-{old.name}"))

    print(
        json.dumps(
            {
                "chat": url,
                "critique_chars": len(answer),
                "mockups": count,
                "files": collect_cards(run_dir, page),
                "page": page,
            }
        )
    )


if __name__ == "__main__":
    main()
