"""API tests covering Task 02 / Task 05 (SR_ID generation, CRUD, validation, upload)."""
import shutil
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase

URL = "/api/mi-product-rates/"
TMP_MEDIA = tempfile.mkdtemp()


@override_settings(MEDIA_ROOT=TMP_MEDIA)
class RateApiTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(TMP_MEDIA, ignore_errors=True)

    def payload(self, **kw):
        data = {"service": "Audit", "executive_level": "Senior", "rate": "1500.50",
                "created_user": "admin", "status": "Active"}
        data.update(kw)
        return data

    def test_sr_id_autogenerates_sequentially(self):
        a = self.client.post(URL, self.payload(), format="multipart")
        b = self.client.post(URL, self.payload(service="Tax"), format="multipart")
        self.assertEqual(a.status_code, 201)
        self.assertEqual((a.data["sr_id"], b.data["sr_id"]), ("SR001", "SR002"))

    def test_client_cannot_set_sr_id(self):
        r = self.client.post(URL, self.payload(sr_id="HACK"), format="multipart")
        self.assertEqual(r.data["sr_id"], "SR001")

    def test_sr_id_not_reused_after_delete_of_older_record(self):
        a = self.client.post(URL, self.payload(), format="multipart").data
        self.client.post(URL, self.payload(), format="multipart")
        self.client.delete(f"{URL}{a['id']}/")
        c = self.client.post(URL, self.payload(), format="multipart")
        self.assertEqual(c.data["sr_id"], "SR003")

    def test_rate_validation(self):
        for bad in ["abc", "-5", "0", "1.234", "9999999999999"]:
            r = self.client.post(URL, self.payload(rate=bad), format="multipart")
            self.assertEqual(r.status_code, 400, bad)
            self.assertIn("rate", r.data)

    def test_required_fields(self):
        r = self.client.post(URL, {}, format="multipart")
        self.assertEqual(r.status_code, 400)
        for f in ("service", "executive_level", "rate"):
            self.assertIn(f, r.data)

    def test_invalid_status(self):
        r = self.client.post(URL, self.payload(status="Maybe"), format="multipart")
        self.assertEqual(r.status_code, 400)

    def test_upload_and_url(self):
        f = SimpleUploadedFile("quote.pdf", b"%PDF-1.4 test", content_type="application/pdf")
        r = self.client.post(URL, self.payload(attachment=f), format="multipart")
        self.assertEqual(r.status_code, 201)
        self.assertTrue(r.data["attachment_url"].startswith("http"))
        self.assertIn("quote", r.data["attachment_url"])

    def test_upload_too_large(self):
        f = SimpleUploadedFile("big.bin", b"x" * (5 * 1024 * 1024 + 1))
        r = self.client.post(URL, self.payload(attachment=f), format="multipart")
        self.assertEqual(r.status_code, 400)

    def test_list_retrieve_put_patch_delete(self):
        rec = self.client.post(URL, self.payload(), format="multipart").data
        self.assertEqual(len(self.client.get(URL).data), 1)
        self.assertEqual(self.client.get(f"{URL}{rec['id']}/").data["service"], "Audit")
        put = self.client.put(f"{URL}{rec['id']}/", self.payload(rate="2000", updated_user="bob"),
                              format="multipart")
        self.assertEqual((put.status_code, put.data["rate"], put.data["sr_id"]), (200, "2000.00", "SR001"))
        pat = self.client.patch(f"{URL}{rec['id']}/", {"status": "Inactive"}, format="multipart")
        self.assertEqual(pat.data["status"], "Inactive")
        self.assertEqual(self.client.delete(f"{URL}{rec['id']}/").status_code, 204)
        self.assertEqual(self.client.get(f"{URL}{rec['id']}/").status_code, 404)

    def test_put_without_created_user(self):
        """The React edit form sends updated_user only; PUT must still succeed."""
        rec = self.client.post(URL, self.payload(), format="multipart").data
        r = self.client.put(f"{URL}{rec['id']}/", {"service": "Audit", "executive_level": "Senior",
                            "rate": "10", "status": "Active", "updated_user": "bob"}, format="multipart")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["created_user"], "admin")
