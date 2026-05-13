from django.urls import path

from .views import (

    CategoryListView,

    ProductByBarcodeView,
    ProductDetailView,
    ProductListCreateView,
    ProductStockUpdateView,
    ProductUpdateView,
    ProductReviewListCreateView,
    ProductReviewModerateView,
    ProductReviewModerationListView,
    ProductReviewRejectView,
    ProductSearchView,
    ProductImageUpdateView,
    ProductImageFromUrlUpdateView,
    ProductDeleteView,

)

urlpatterns = [
    path('', ProductListCreateView.as_view(), name='product-list'),
    path('by-barcode/', ProductByBarcodeView.as_view(), name='product-by-barcode'),
    path('create/', ProductListCreateView.as_view(), name='product-create'),

    path('<int:id>/stock/', ProductStockUpdateView.as_view(), name='product-stock-update'),
    path('<int:id>/update/', ProductUpdateView.as_view(), name='product-update'),
    path('<int:id>/image/', ProductImageUpdateView.as_view(), name='product-image-update'),
    path('<int:id>/image-from-url/', ProductImageFromUrlUpdateView.as_view(), name='product-image-from-url-update'),

    path('<int:id>/delete/', ProductDeleteView.as_view(), name='product-delete'),

    path('search/', ProductSearchView.as_view(), name='product-search'),
    path('categories/', CategoryListView.as_view(), name='category-list'),

    path('reviews/moderation/', ProductReviewModerationListView.as_view(), name='product-review-moderation-list'),
    path('reviews/<int:pk>/approve/', ProductReviewModerateView.as_view(), name='product-review-approve'),
    path('reviews/<int:pk>/reject/', ProductReviewRejectView.as_view(), name='product-review-reject'),
    path('<int:id>/reviews/', ProductReviewListCreateView.as_view(), name='product-reviews'),
    path('<int:id>/', ProductDetailView.as_view(), name='product-detail'),
]


