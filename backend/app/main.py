from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from app.core.compression import JsonGZipMiddleware
from app.core.config import get_settings
from app.core.errors import register_error_handlers
from app.infrastructure.sql import models_registry  # noqa: F401 - Register all models
from app.modules.attachments.api import router as attachments_router
from app.modules.bug_reports.api.bug_reports import router as bug_reports_router
from app.modules.calendar.api import router as calendar_router
from app.modules.calendar.services import install_calendar_access_log_filter
from app.modules.core_data.api.users import router as users_router
from app.modules.departments.api import router as departments_router
from app.modules.pi.api.beneficiaries import router as beneficiaries_router
from app.modules.pi.api.functions import router as functions_router
from app.modules.pi.api.groups import router as groups_router
from app.modules.pi.api.imports import router as imports_router
from app.modules.pi.api.volunteers import router as volunteers_router
from app.modules.recruitment.api import router as recruitment_router
from app.modules.security.api import router as security_router
from app.modules.tasks.api import router as tasks_router


@asynccontextmanager
async def lifespan(application: FastAPI):
    # Tables are managed by Alembic migrations.
    # Fail fast when the file storage is not configured.
    get_settings().require_neon_storage()
    yield


app = FastAPI(
    title="PaPka",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(JsonGZipMiddleware, minimum_size=1024)

register_error_handlers(app)
install_calendar_access_log_filter()


@app.get("/", include_in_schema=False)
def root_redirect():
    return RedirectResponse(url="/docs")


# Auth endpoints (no /api/v1 prefix for backward compatibility)
app.include_router(security_router)

# API v1 endpoints
app.include_router(users_router, prefix="/api/v1")
app.include_router(volunteers_router, prefix="/api/v1")
app.include_router(functions_router, prefix="/api/v1")
app.include_router(beneficiaries_router, prefix="/api/v1")
app.include_router(groups_router, prefix="/api/v1")
app.include_router(imports_router, prefix="/api/v1")
app.include_router(attachments_router, prefix="/api/v1")
app.include_router(bug_reports_router, prefix="/api/v1")
app.include_router(departments_router, prefix="/api/v1")
app.include_router(recruitment_router, prefix="/api/v1")
app.include_router(calendar_router, prefix="/api/v1")
app.include_router(tasks_router, prefix="/api/v1")
