import logging
import os
import subprocess
from datetime import datetime
from urllib.parse import urlparse

from .core.config import get_settings

log = logging.getLogger(__name__)


def _pg_dump_cmd(dsn: str, out_path: str) -> list[str]:
    """
    Build a pg_dump command from a SQLAlchemy DSN.
    Supports formats like postgresql+psycopg://user:pass@host:port/db
    """
    url = urlparse(dsn.replace("+psycopg", ""))
    env = os.environ.copy()
    if url.password:
        env["PGPASSWORD"] = url.password
    host = url.hostname or "localhost"
    port = str(url.port or "5432")
    user = url.username or "postgres"
    dbname = (url.path or "/postgres").lstrip("/")

    cmd = [
        "pg_dump",
        "-Fc",  # custom format (compressed)
        "-h",
        host,
        "-p",
        port,
        "-U",
        user,
        "-f",
        out_path,
        dbname,
    ]
    return cmd, env


def backup_database() -> str:
    """
    Run pg_dump to EXPORT_DIR/db_backups/liquetax_YYYYMMDD.dump
    Requires pg_dump installed and accessible in PATH.
    """
    settings = get_settings()
    if not settings.backup_enabled:
        log.info("Backups disabled; set BACKUP_ENABLED=1 to enable")
        return ""

    base_dir = os.path.join(settings.export_dir, "db_backups")
    os.makedirs(base_dir, exist_ok=True)
    ts = datetime.utcnow().strftime("%Y%m%d")
    out_path = os.path.join(base_dir, f"liquetax_{ts}.dump")

    cmd, env = _pg_dump_cmd(settings.database_url, out_path)
    try:
        subprocess.check_call(cmd, env=env)
        log.info("Database backup written to %s", out_path)
        return out_path
    except FileNotFoundError:
        log.error("pg_dump not found in PATH; skipping backup")
    except subprocess.CalledProcessError as e:
        log.error("pg_dump failed: %s", e)
    return ""