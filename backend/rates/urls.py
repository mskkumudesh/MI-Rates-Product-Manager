from rest_framework.routers import DefaultRouter

from .views import MIProductRateViewSet

router = DefaultRouter()
router.register("mi-product-rates", MIProductRateViewSet, basename="mi-product-rates")
urlpatterns = router.urls
