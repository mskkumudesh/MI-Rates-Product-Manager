"""Task 01 - database model (table created via Django ORM, no manual SQL)."""
from django.db import models


class MIProductRate(models.Model):
    STATUS_ACTIVE = "Active"
    STATUS_INACTIVE = "Inactive"
    STATUS_CHOICES = [(STATUS_ACTIVE, "Active"), (STATUS_INACTIVE, "Inactive")]

    # ID is the implicit AutoField primary key; declared explicitly for clarity.
    id = models.AutoField(primary_key=True, db_column="ID")
    # Generated in save() as SR001, SR002 ... never supplied by the client.
    sr_id = models.CharField(max_length=20, unique=True, editable=False, db_column="SR_ID")
    service = models.CharField(max_length=150, db_column="SERVICE")
    executive_level = models.CharField(max_length=100, db_column="EXECUTIVE_LEVEL")
    rate = models.DecimalField(max_digits=12, decimal_places=2, db_column="RATE")
    created_date = models.DateTimeField(auto_now_add=True, db_column="CREATED_DATE")
    created_user = models.CharField(max_length=100, db_column="CREATED_USER")
    updated_date = models.DateTimeField(auto_now=True, db_column="UPDATED_DATE")
    updated_user = models.CharField(max_length=100, null=True, blank=True, db_column="UPDATED_USER")
    status = models.CharField(
        max_length=10, choices=STATUS_CHOICES, default=STATUS_ACTIVE, db_column="STATUS"
    )
    attachment = models.FileField(
        upload_to="attachments/%Y/%m/", null=True, blank=True, db_column="ATTACHMENT"
    )
    comments = models.CharField(max_length=500, null=True, blank=True, db_column="COMMENTS")

    class Meta:
        db_table = "SIA_MI_PRODUCT_RATES"
        ordering = ["-id"]

    def __str__(self):
        return f"{self.sr_id} - {self.service} ({self.executive_level})"

    @staticmethod
    def _next_sr_id():
        """Return the next SR_ID (SR001, SR002, ...) based on the highest existing number."""
        last = 0
        for value in MIProductRate.objects.values_list("sr_id", flat=True):
            try:
                last = max(last, int(value[2:]))
            except ValueError:
                continue
        return f"SR{last + 1:03d}"

    def save(self, *args, **kwargs):
        # Auto-generate SR_ID only on first insert.
        # (Retry loop guards against two simultaneous creates picking the same number.)
        if self.sr_id:
            return super().save(*args, **kwargs)
        from django.db import IntegrityError, transaction
        for _ in range(5):
            self.sr_id = self._next_sr_id()
            try:
                with transaction.atomic():
                    return super().save(*args, **kwargs)
            except IntegrityError:
                self.sr_id = ""
        raise IntegrityError("Could not generate a unique SR_ID")
