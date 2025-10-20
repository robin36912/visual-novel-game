import logging
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from sqlalchemy.orm import Session

from .deps import get_db
from .exporters import export_leads_csv, export_leads_to_sheets
from .backups import backup_database
from .core.config import get_settings

log = logging.getLogger(__name__)


class SchedulerService:
    def __init__(self):
        self.scheduler = BackgroundScheduler(timezone="UTC")
        self.started = False

    def start(self, app):
        if self.started:
            return
        # Nightly at 02:00 UTC (configure as needed)
        self.scheduler.add_job(self.run_nightly, CronTrigger(hour=2, minute=0), args=[app], id="nightly_export", replace_existing=True)
        # Backups at 03:00 UTC if enabled
        self.scheduler.add_job(self.run_backup, CronTrigger(hour=3, minute=0), id="db_backup", replace_existing=True)
        self.scheduler.start()
        self.started = True
        log.info("Scheduler started with nightly export at 02:00 UTC and backups at 03:00 UTC")

    def shutdown(self):
        if self.started:
            self.scheduler.shutdown(wait=False)
            self.started = False
            log.info("Scheduler shut down")

    def run_nightly(self, app):
        # Use a fresh DB session
        try:
            db_gen = get_db()
            db: Session = next(db_gen)
            try:
                path = export_leads_csv(db)
                log.info("Nightly export: leads CSV at %s", path)
                # Fire-and-forget Sheets
                import asyncio

                asyncio.run(export_leads_to_sheets(db))
            finally:
                try:
                    next(db_gen)
                except StopIteration:
                    pass
        except Exception as e:
            log.exception("Nightly export failed: %s", e)

    def run_backup(self):
        try:
            if not get_settings().backup_enabled:
                return
            backup_database()
        except Exception as e:
            log.exception("Backup job failed: %s", e)


scheduler_service = SchedulerService()