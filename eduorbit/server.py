"""Zero-dependency HTTP API and 3D console server for EduOrbit 3D."""

from __future__ import annotations

import json
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

from .finance import CollegeOffer, analyze_college_offer, compare_offers, default_scenarios

WEB_DIR = Path(__file__).resolve().parent.parent / "web"


class EduOrbitHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def _send_json(self, data: dict[str, Any], status: int = 200) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        if self.path == "/api/health":
            self._send_json({"status": "ok", "engine": "eduorbit-python"})
            return
        if self.path == "/api/defaults":
            offers = [CollegeOffer(**d) for d in default_scenarios()]
            self._send_json({"scenarios": default_scenarios(), "comparison": compare_offers(offers)})
            return
        super().do_GET()

    def do_POST(self) -> None:
        if self.path == "/api/analyze":
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(min(length, 100_000)).decode("utf-8") or "{}")
            offer = CollegeOffer(
                name=str(body.get("name", "Custom Offer")),
                tuition_per_year=float(body.get("tuition_per_year", 15000)),
                housing_books_per_year=float(body.get("housing_books_per_year", 12000)),
                grants_scholarships_per_year=float(body.get("grants_scholarships_per_year", 8000)),
                family_work_per_year=float(body.get("family_work_per_year", 5000)),
                years=int(body.get("years", 4)),
                loan_apr_percent=float(body.get("loan_apr_percent", 5.5)),
                subsidized_ratio=float(body.get("subsidized_ratio", 0.45)),
                expected_starting_salary=float(body.get("expected_starting_salary", 68000)),
                repayment_years=int(body.get("repayment_years", 10)),
            )
            self._send_json(analyze_college_offer(offer))
            return
        self._send_json({"error": "Not found"}, status=404)

    def log_message(self, format: str, *args: Any) -> None:
        return


def main() -> int:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8767
    srv = ThreadingHTTPServer(("127.0.0.1", port), EduOrbitHandler)
    print(f"EduOrbit 3D running at http://127.0.0.1:{port}")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
