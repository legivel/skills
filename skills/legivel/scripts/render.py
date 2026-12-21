#!/usr/bin/env python3
"""Render a Markdown file to a PDF with the legivel REST API.

    python3 render.py INPUT.md OUTPUT.pdf [--language TAG] [--page-size SIZE]
                      [--idempotency-key KEY] [--timeout SECONDS]

The script reads the API key from the environment variable LEGIVEL_API_KEY.
It never prints the key and never writes it to a file.
It sends one POST to https://api.legivel.com/v1/render with a JSON body.
It writes OUTPUT.pdf only when the answer is 200 with a PDF body.
It prints exactly one JSON line on standard output.

Success:
    {"ok": true, "path": ..., "bytes": ..., "sha256": ..., "pages": ...,
     "warnings": [...], "standards": [...], "language": ...,
     "language_source": ..., "replay": false, "idempotency_key": ...}

Failure:
    {"ok": false, "where": "local" or "api", "status": ..., "code": ...,
     "message": ..., "idempotency_key": ...}

Exit codes, by class:
    0  The PDF is written.
    2  Wrong arguments, input file or output folder. Nothing was sent.
    3  LEGIVEL_API_KEY is not set. Nothing was sent.
    4  The API refused the request or the document. Change it, then send it again.
    5  The account must act: the key, the plan, the email address or the documents of the period.
    6  Try again later with the same idempotency key.
    7  No answer from the API. The network to api.legivel.com may be blocked.
    8  The answer was not what the API contract says. No file was written.
    9  The PDF was rendered and counted, but the file could not be written.
       Send the request again with the same idempotency key.

The JSON line is ASCII. Other characters are written as \\uXXXX escapes.

Python 3.8 or later. Standard library only.
"""

import argparse
import hashlib
import http.client
import json
import os
import sys
import tempfile
import urllib.error
import urllib.request
import uuid

API_URL = "https://api.legivel.com"
RENDER_PATH = "/v1/render"
KEY_VARIABLE = "LEGIVEL_API_KEY"
USER_AGENT = "legivel-skill-render/1.0.0"

EXIT_OK = 0
EXIT_USAGE = 2
EXIT_NO_KEY = 3
EXIT_REFUSED = 4
EXIT_ACCOUNT = 5
EXIT_RETRY = 6
EXIT_NETWORK = 7
EXIT_UNEXPECTED = 8
EXIT_NOT_SAVED = 9

# Fields of the error body that help the caller decide what to do.
ERROR_EXTRAS = ("reason", "limit", "resource_id", "line", "table", "issues")


def finish(payload, exit_code):
    """Print the one JSON line and stop.

    The line is ASCII, so it prints on a console of any encoding.
    """
    sys.stdout.write(json.dumps(payload) + "\n")
    sys.stdout.flush()
    sys.exit(exit_code)


def fail_local(code, message, exit_code, idempotency_key=None):
    payload = {"ok": False, "where": "local", "status": None, "code": code, "message": message}
    if idempotency_key is not None:
        payload["idempotency_key"] = idempotency_key
    finish(payload, exit_code)


class Parser(argparse.ArgumentParser):
    def error(self, message):
        fail_local("usage", message + ". Run with --help for the arguments.", EXIT_USAGE)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """The key is sent to one host only. A redirect is never followed."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def parse_arguments(argv):
    parser = Parser(
        description="Render a Markdown file to a PDF with the legivel REST API. "
        "The API key is read from the environment variable LEGIVEL_API_KEY.",
    )
    parser.add_argument("input", help="the Markdown file to render")
    parser.add_argument("output", help="the PDF file to write")
    parser.add_argument("--language", help="the document language as a tag, such as en-GB")
    parser.add_argument("--page-size", help="the page size, such as A4, 'A5 landscape' or '210mm 99mm'")
    parser.add_argument(
        "--idempotency-key",
        help="1 to 128 characters. Use the key of the first attempt to retry at no charge. Default: a new UUID",
    )
    parser.add_argument("--timeout", type=float, default=180.0, help="seconds to wait for the answer (default 180)")
    return parser.parse_args(argv)


def read_markdown(path):
    try:
        with open(path, "rb") as handle:
            raw = handle.read()
    except OSError as error:
        fail_local("input_not_readable", "Cannot read %s: %s." % (path, error.strerror), EXIT_USAGE)
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        fail_local("input_not_utf8", "%s is not UTF-8 text." % path, EXIT_USAGE)
    if not text.strip():
        fail_local("input_empty", "%s has no Markdown to render." % path, EXIT_USAGE)
    return text


def check_output(path):
    folder = os.path.dirname(os.path.abspath(path))
    if not path.lower().endswith(".pdf"):
        fail_local("usage", "The output file name must end in .pdf.", EXIT_USAGE)
    if not os.path.isdir(folder) or not os.access(folder, os.W_OK):
        fail_local("output_not_writable", "Cannot write to the folder %s." % folder, EXIT_USAGE)
    return folder


def read_key():
    key = os.environ.get(KEY_VARIABLE, "").strip()
    if not key:
        fail_local(
            "missing_api_key",
            KEY_VARIABLE + " is not set in the environment. The person who owns the account creates a key "
            "on the account page and sets the variable. Do not ask for the key in the conversation.",
            EXIT_NO_KEY,
        )
    if any(ord(char) < 33 or ord(char) > 126 for char in key):
        fail_local("invalid_api_key_variable", KEY_VARIABLE + " has characters that a key cannot hold.", EXIT_NO_KEY)
    return key


def header_list(headers, name):
    value = headers.get(name)
    if not value:
        return []
    return [item.strip() for item in value.split(",") if item.strip()]


def header_int(headers, name):
    value = headers.get(name)
    try:
        return int(value) if value is not None else None
    except ValueError:
        return None


def exit_code_for(status, code):
    if code == "idempotency_replay_limit":
        return EXIT_REFUSED
    if status in (401, 402, 403):
        return EXIT_ACCOUNT
    if status == 429 or status >= 500 or code == "idempotency_in_progress":
        return EXIT_RETRY
    return EXIT_REFUSED


def fail_api(status, headers, body, idempotency_key):
    """Report an error answer. The body is JSON with `code` and `error`."""
    code = None
    message = None
    extras = {}
    try:
        parsed = json.loads(body.decode("utf-8"))
        if isinstance(parsed, dict):
            code = parsed.get("code")
            message = parsed.get("error")
            extras = {name: parsed[name] for name in ERROR_EXTRAS if name in parsed}
            if isinstance(parsed.get("warnings"), list):
                extras["warnings"] = [item.get("code") for item in parsed["warnings"] if isinstance(item, dict)]
    except (ValueError, UnicodeDecodeError):
        pass
    if not isinstance(code, str):
        finish(
            {
                "ok": False,
                "where": "api",
                "status": status,
                "code": "unexpected_response",
                "message": "The answer has status %d and no error code." % status,
                "idempotency_key": idempotency_key,
            },
            EXIT_RETRY if status >= 500 else EXIT_UNEXPECTED,
        )
    payload = {"ok": False, "where": "api", "status": status, "code": code, "message": message}
    payload.update(extras)
    retry_after = header_int(headers, "Retry-After")
    if retry_after is not None:
        payload["retry_after"] = retry_after
    payload["idempotency_key"] = idempotency_key
    finish(payload, exit_code_for(status, code))


def write_pdf(folder, path, pdf):
    handle, temporary = tempfile.mkstemp(prefix=".legivel-", suffix=".tmp", dir=folder)
    try:
        with os.fdopen(handle, "wb") as out:
            out.write(pdf)
        if os.name == "posix":
            # mkstemp makes the file private. Give it the mode of a normal new file.
            umask = os.umask(0)
            os.umask(umask)
            os.chmod(temporary, 0o666 & ~umask)
        os.replace(temporary, path)
    except OSError:
        if os.path.exists(temporary):
            os.unlink(temporary)
        raise


def main(argv=None):
    args = parse_arguments(sys.argv[1:] if argv is None else argv)
    markdown = read_markdown(args.input)
    folder = check_output(args.output)

    idempotency_key = args.idempotency_key or str(uuid.uuid4())
    if not 1 <= len(idempotency_key) <= 128 or any(ord(char) < 32 or ord(char) > 126 for char in idempotency_key):
        fail_local("usage", "The idempotency key is 1 to 128 printable ASCII characters.", EXIT_USAGE)

    key = read_key()

    body = {"markdown": markdown, "filename": os.path.basename(args.output)}
    if args.language:
        body["language"] = args.language
    if args.page_size:
        body["page"] = {"size": args.page_size}

    request = urllib.request.Request(
        API_URL + RENDER_PATH,
        data=json.dumps(body).encode("utf-8"),
        method="POST",
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json",
            "Accept": "application/pdf, application/json",
            "Idempotency-Key": idempotency_key,
            "User-Agent": USER_AGENT,
        },
    )
    opener = urllib.request.build_opener(NoRedirect)

    try:
        with opener.open(request, timeout=args.timeout) as response:
            status = response.status
            headers = response.headers
            payload = response.read()
    except urllib.error.HTTPError as error:
        try:
            error_body = error.read()
        except (http.client.HTTPException, OSError):
            error_body = b""
        fail_api(error.code, error.headers, error_body, idempotency_key)
    except (urllib.error.URLError, http.client.HTTPException, OSError) as error:
        reason = getattr(error, "reason", None) or error.__class__.__name__
        fail_local(
            "network_error",
            "No answer from api.legivel.com: %s. If a sandbox blocks the network, allow the domain api.legivel.com."
            % reason,
            EXIT_NETWORK,
            idempotency_key,
        )

    content_type = (headers.get("Content-Type") or "").split(";")[0].strip().lower()
    if status != 200 or content_type != "application/pdf" or not payload.startswith(b"%PDF-"):
        finish(
            {
                "ok": False,
                "where": "api",
                "status": status,
                "code": "unexpected_response",
                "message": "The answer is not a PDF (status %d, content type %s). No file was written."
                % (status, content_type or "none"),
                "idempotency_key": idempotency_key,
            },
            EXIT_UNEXPECTED,
        )

    digest = hashlib.sha256(payload).hexdigest()
    reported = (headers.get("X-Legivel-SHA256") or "").strip().lower()
    if reported and reported != digest:
        finish(
            {
                "ok": False,
                "where": "api",
                "status": status,
                "code": "sha256_mismatch",
                "message": "The bytes received do not match X-Legivel-SHA256. No file was written. "
                "Send the request again with the same idempotency key.",
                "idempotency_key": idempotency_key,
            },
            EXIT_UNEXPECTED,
        )

    try:
        write_pdf(folder, args.output, payload)
    except OSError as error:
        fail_local(
            "output_not_writable",
            "The PDF was rendered and counted, but %s could not be written: %s. "
            "Close the file if it is open. Then send the request again with --idempotency-key "
            "and the key of this answer. That uses no second document." % (args.output, error.strerror),
            EXIT_NOT_SAVED,
            idempotency_key,
        )

    result = {
        "ok": True,
        "path": os.path.abspath(args.output),
        "bytes": len(payload),
        "sha256": digest,
        "pages": header_int(headers, "X-Legivel-Pages"),
        "warnings": header_list(headers, "X-Legivel-Warnings"),
        "standards": header_list(headers, "X-Legivel-Standards"),
        "language": headers.get("X-Legivel-Language"),
        "language_source": headers.get("X-Legivel-Language-Source"),
        "replay": (headers.get("X-Legivel-Replay") or "").strip().lower() == "true",
        "idempotency_key": idempotency_key,
    }
    resources_failed = headers.get("X-Legivel-Resources-Failed")
    if resources_failed:
        result["resources_failed"] = resources_failed
    finish(result, EXIT_OK)


if __name__ == "__main__":
    main()
