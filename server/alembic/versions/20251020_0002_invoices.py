"""invoices and payment logs

Revision ID: 20251020_0002_invoices
Revises: 20251020_0001_initial
Create Date: 2025-10-20 00:10:00.000000
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "20251020_0002_invoices"
down_revision = "20251020_0001_initial"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "invoices",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("tenant_id", sa.String(length=36), sa.ForeignKey("tenants.id"), nullable=False),
        sa.Column("client_id", sa.String(length=36), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("amount", sa.Integer, nullable=False),
        sa.Column("currency", sa.String(length=8), nullable=False, server_default="INR"),
        sa.Column("status", sa.String(length=24), nullable=False, server_default="unpaid"),
        sa.Column("razorpay_order_id", sa.String(length=64), nullable=True),
        sa.Column("receipt_no", sa.String(length=64), nullable=True),
        sa.Column("pdf_url", sa.String(length=512), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=False), nullable=False),
        sa.Column("paid_at", sa.DateTime(timezone=False), nullable=True),
    )
    op.create_index("ix_invoices_order", "invoices", ["razorpay_order_id"], unique=False)

    op.create_table(
        "payment_logs",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("invoice_id", sa.String(length=36), sa.ForeignKey("invoices.id"), nullable=False),
        sa.Column("provider_event", sa.String(length=64), nullable=False),
        sa.Column("signature_ok", sa.Boolean, nullable=False, server_default=sa.sql.expression.false()),
        sa.Column("payload", sa.String(length=4000), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=False), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("payment_logs")
    op.drop_index("ix_invoices_order", table_name="invoices")
    op.drop_table("invoices")