"""WirasatWizard API.

Run (from the project folder, with the virtual environment active):
    uvicorn api.main:app --reload

Then open http://127.0.0.1:8000/docs to try every endpoint in the browser.
"""
from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, RedirectResponse

from engine.heirs import Case, InputError, PredeceasedChild
from engine.inference import EngineError, distribute

from .schemas import CaseIn, DistributionOut, ErrorResponse, MetaOut
from .serializers import build_meta, distribution_out

app = FastAPI(
    title="WirasatWizard API",
    version="1.0.0",
    description="Islamic inheritance (Faraid) calculations, Hanafi school, with optional "
                "Pakistani law (MFLO 1961 s.4). Educational use only.",
)

_META = build_meta()   # fixed for the life of the process


def _error(status: int, kind: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"type": kind, "message": message}})


@app.exception_handler(RequestValidationError)
async def _bad_request(_: Request, exc: RequestValidationError) -> JSONResponse:
    """Turn FastAPI's technical validation errors into one readable sentence."""
    first = exc.errors()[0]
    where = " > ".join(str(p) for p in first.get("loc", ()) if p != "body")
    return _error(422, "input", f"{where}: {first.get('msg', 'invalid value')}" if where
                  else first.get("msg", "Invalid request"))


@app.get("/", include_in_schema=False)
def root() -> RedirectResponse:
    """Until the frontend exists (Stage 2), send visitors to the interactive API page."""
    return RedirectResponse("/docs")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "version": app.version}


@app.get("/api/meta", response_model=MetaOut)
def meta() -> MetaOut:
    """Everything the input screen needs: heir types, groups, limits and rule modes."""
    return _META


@app.post("/api/distribute", response_model=DistributionOut,
          responses={422: {"model": ErrorResponse}, 500: {"model": ErrorResponse}})
def distribute_case(body: CaseIn):
    """Calculate one case. Input mistakes return 422 with the engine's own explanation."""
    case = Case(
        # The engine converts amounts with to_money(), so exact Decimals are safe here
        # even though Case's type hints say float.
        heirs=body.heirs, estate=body.estate, funeral=body.funeral, debts=body.debts,  # pyright: ignore[reportArgumentType]
        will=body.will, will_to_heir=body.will_to_heir, mode=body.mode,  # pyright: ignore[reportArgumentType]
        predeceased=[PredeceasedChild(p.gender, p.sons, p.daughters, p.name.strip())
                     for p in body.predeceased],
        spouse_takes_remainder=body.spouse_takes_remainder)
    try:
        result = distribute(case)
    except InputError as e:
        return _error(422, "input", str(e))
    except EngineError as e:
        # Never send a result that does not add up.
        return _error(500, "engine", f"{e} The result was withheld because it would be wrong.")
    return distribution_out(case, result)