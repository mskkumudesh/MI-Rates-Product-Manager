"""Task 02 - serializer with validation."""
from decimal import Decimal

from rest_framework import serializers

from .models import MIProductRate

MAX_UPLOAD_MB = 5


class MIProductRateSerializer(serializers.ModelSerializer):
    # Absolute URL of the uploaded file so the frontend can link to it directly.
    attachment_url = serializers.SerializerMethodField()

    class Meta:
        model = MIProductRate
        fields = [
            "id", "sr_id", "service", "executive_level", "rate",
            "created_date", "created_user", "updated_date", "updated_user",
            "status", "attachment", "attachment_url", "comments",
        ]
        read_only_fields = ["id", "sr_id", "created_date", "updated_date"]
        extra_kwargs = {
            "attachment": {"required": False, "allow_null": True},
            # Required on create only (enforced in validate()), so PUT edits may omit it.
            "created_user": {"required": False},
        }

    def get_attachment_url(self, obj):
        if not obj.attachment:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.attachment.url) if request else obj.attachment.url

    def validate_service(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Service name cannot be blank.")
        return value

    def validate_rate(self, value):
        if value <= Decimal("0"):
            raise serializers.ValidationError("Rate must be greater than zero.")
        return value

    def validate_attachment(self, value):
        if value and value.size > MAX_UPLOAD_MB * 1024 * 1024:
            raise serializers.ValidationError(f"File must be smaller than {MAX_UPLOAD_MB} MB.")
        return value

    def validate(self, attrs):
        # CREATED_USER is mandatory when creating (not on update).
        if self.instance is None and not attrs.get("created_user", "").strip():
            raise serializers.ValidationError({"created_user": "This field is required."})
        return attrs
