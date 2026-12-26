import base64
import contextlib
import io
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import chatgpt_propose as propose


class Browser:
    """Answers what the script asks the page, in place of Orca."""

    def __init__(self, answers=(), cards=(), images=(), sent=0, failed=(), panels="") -> None:
        self.answers, self.cards, self.images = list(answers), dict(cards), list(images)
        self.sent, self.failed, self.panels = sent, list(failed), panels
        self.uploads, self.messages, self.downloads, self.open = [], [], [], None

    def js(self, page: str, expression: str) -> str:
        if expression == propose.FAILED_CHIP:
            return self.failed.pop(0) if self.failed else "none"
        if expression == propose.SENT_ATTACHMENTS:
            return str(self.sent)
        if expression == propose.CARD_NAMES:
            return json.dumps(list(self.cards))
        if expression == propose.PANELS:
            shown = [self.cards[self.open]] if self.open else []
            return json.dumps(["the list of chats, longer than any preview", *shown])
        if expression == propose.IMAGE_SRCS:
            return json.dumps([f"blob:{n}" for n in range(len(self.images))])
        for n, image in enumerate(self.images):
            if f'"blob:{n}"' in expression:
                return self.url(image)
        for name in self.cards:
            if propose.CARD_LABEL + name in expression and ".click()" in expression:
                self.open = name
        if expression == f"({propose.CARD_IMAGE}).src":
            if not propose.is_image(self.open):
                raise TimeoutError(f"{self.open} has no image preview")
            return self.url(self.cards[self.open])
        return "https://chat.example/c/1" if expression == "location.href" else "true"

    def url(self, data: bytes) -> str:
        return "data:image/png;base64," + base64.b64encode(data).decode()

    def orca(self, *args: str) -> dict:
        if args[0] == "download":
            Path(args[args.index("--path") + 1]).write_bytes(self.cards[self.open])
        return {"browserPageId": "page"}

    def run(self, *argv: object) -> str:
        """Run the script's main; the real waits, sending and settling are left out."""
        stubs = {
            "js": self.js,
            "orca": self.orca,
            "wait_for": lambda *_: None,
            "settle": lambda *_: None,
            "select_model": lambda *_: None,
            "read_answer": lambda *_: self.answers.pop(0) if len(self.answers) > 1 else self.answers[0],
            "upload": lambda _page, path: self.uploads.append(Path(path).name),
            "send_and_wait": lambda _page, text, *_: self.messages.append(text),
        }
        output = io.StringIO()
        with (
            mock.patch.multiple(propose, **stubs),
            mock.patch.object(propose.time, "sleep"),
            mock.patch.object(sys, "argv", ["chatgpt_propose.py", *map(str, argv)]),
            contextlib.redirect_stdout(output),
            contextlib.redirect_stderr(io.StringIO()),
        ):
            propose.main()
        return output.getvalue()


LONG = "a long answer " * 20


class ProposeTests(unittest.TestCase):
    def setUp(self) -> None:
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.dir = Path(temporary.name)
        (self.dir / "prompt.md").write_text("the question")
        self.message = self.dir / "message.md"
        self.message.write_text("the next question")

    def shots(self, *names: str) -> list[Path]:
        for name in names:
            (self.dir / name).write_bytes(name.encode())
        return [self.dir / name for name in names]

    def critique(self) -> str:
        return (self.dir / "critique.md").read_text()

    def test_a_page_left_in_codex_mode_is_switched_to_chat(self) -> None:
        state, pressed = {"mode": "Codex", "menu": False}, []

        def js(page: str, expression: str) -> str:
            if "pointerdown" in expression:
                if state["menu"]:
                    state["mode"] = "ChatGPT"
                state["menu"] = True
                pressed.append(expression)
                return "ok"
            if "role=menuitem" in expression:
                return str(state["menu"]).lower()
            in_codex = state["mode"] == "Codex"
            return str(in_codex is ("=== 'false'" not in expression)).lower()

        with mock.patch.object(propose, "js", js):
            propose.leave_codex_mode("page")
            self.assertEqual((state["mode"], len(pressed)), ("ChatGPT", 2))
            propose.leave_codex_mode("page")
        self.assertEqual(len(pressed), 2)

    def test_a_question_without_screenshots_is_sent(self) -> None:
        browser = Browser(answers=["short"])
        browser.run(self.dir)
        self.assertEqual(browser.messages, ["the question"])
        self.assertEqual(self.critique(), "short\n")

    def test_an_answer_in_a_document_is_part_of_the_critique(self) -> None:
        shots = self.shots("a.png")
        browser = Browser(answers=["summary"], cards={"CLAUDE.md": "the review"}, sent=1)
        browser.run(self.dir, *shots)
        # No second message asks for a critique that is already there.
        self.assertEqual(browser.messages, ["the question"])
        self.assertEqual(self.critique(), "summary\n\n# reply-CLAUDE.md\n\nthe review\n")
        self.assertEqual((self.dir / "reply-CLAUDE.md").read_text(), "the review\n")
        self.assertFalse((self.dir / "CLAUDE.md").exists())

    def test_a_pdf_answer_is_downloaded(self) -> None:
        browser = Browser(answers=["before", LONG], cards={"answer.pdf": b"%PDF"})
        out = browser.run(self.dir, "--followup", "page", self.message)
        self.assertEqual((self.dir / "reply-answer.pdf").read_bytes(), b"%PDF")
        self.assertIn('"files": ["reply-answer.pdf"]', out)

    def test_the_answer_before_the_follow_up_is_not_saved_again(self) -> None:
        (self.dir / "critique.md").write_text("kept")
        for mode in (["--followup"], ["--followup-images"]):
            browser = Browser(answers=[LONG])
            with self.assertRaisesRegex(SystemExit, "--collect page"):
                browser.run(self.dir, *mode, "page", self.message)
            self.assertEqual(self.critique(), "kept")

    def test_the_failed_screenshot_is_the_one_sent_again(self) -> None:
        shots = self.shots("orders.png", "orders-panel.png", "my orders.png")
        for label, name in (
            ("Quitar orders-panel.png", "orders-panel.png"),
            ("Quitar orders.png", "orders.png"),
            ("Quitar my_orders.png", "my orders.png"),
        ):
            browser = Browser(answers=[LONG], sent=3, failed=[label])
            browser.run(self.dir, *shots)
            self.assertEqual(browser.uploads[3:], [name])

    def test_a_follow_up_round_checks_its_screenshots(self) -> None:
        shots = self.shots("a.png", "b.png", "notes.pdf")
        browser = Browser(answers=["before", LONG], sent=1, failed=["Quitar b.png"])
        with self.assertRaisesRegex(RuntimeError, "carried 1 of 2 screenshots"):
            browser.run(self.dir, "--followup-images", "page", self.message, *shots)
        self.assertEqual(browser.uploads, ["a.png", "b.png", "notes.pdf", "b.png"])

    def test_no_round_overwrites_an_earlier_image(self) -> None:
        kept = set()
        for number, count in enumerate((3, 1, 3, 1)):
            images = [f"{number}-{n}".encode() for n in range(count)]
            kept.update(images)
            # Reading the same round twice adds nothing.
            for _ in range(2):
                Browser(answers=[LONG], images=images).run(self.dir, "--collect", "page")
            current = sorted(self.dir.glob("mockup-*.png"))
            self.assertEqual([path.read_bytes() for path in current], images)
        saved = [path.read_bytes() for path in self.dir.glob("*mockup-*.png")]
        self.assertEqual(sorted(saved), sorted(kept))

    def test_a_file_card_never_replaces_a_file(self) -> None:
        self.shots("home.png")
        for content in (b"first", b"second", b"second"):
            Browser(answers=[LONG], cards={"home.png": content}).run(self.dir, "--collect", "page")
        self.assertEqual((self.dir / "home.png").read_bytes(), b"home.png")
        self.assertEqual((self.dir / "home-2.png").read_bytes(), b"first")
        self.assertEqual((self.dir / "home-3.png").read_bytes(), b"second")

    def test_a_failed_browser_call_names_the_call_and_the_reply(self) -> None:
        for stdout, reply in (
            ("", ""),
            ("not JSON", "not JSON"),
            (json.dumps({"ok": False, "error": {"code": "timed_out"}}), "timed_out"),
        ):
            done = subprocess.CompletedProcess([], 7, stdout, "the page is busy")
            with (
                self.subTest(stdout=stdout),
                mock.patch.object(propose.subprocess, "run", return_value=done),
                self.assertRaisesRegex(
                    RuntimeError, f"orca eval --page page.*exit code 7: .*{reply}.*the page is busy"
                ),
            ):
                propose.orca("eval", "--page", "page")

    def test_the_survey_line_is_not_part_of_the_answer(self) -> None:
        survey = "¿Te ha resultado útil esta conversación hasta ahora?"
        for page, answer in (
            (f"The review.\n\n{survey}\n", "The review."),
            (f"{survey} is a survey line.", f"{survey} is a survey line."),
        ):
            with mock.patch.object(propose, "js", return_value=page):
                self.assertEqual(propose.read_answer("page"), answer)


if __name__ == "__main__":
    unittest.main()
