from rest_framework.routers import DefaultRouter
from .views import ProductQuestionViewSet, ProductViewSet

router = DefaultRouter()
router.register("questions", ProductQuestionViewSet, basename="product-questions")
router.register("", ProductViewSet, basename="products")
urlpatterns = router.urls
