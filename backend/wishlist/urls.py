from django.urls import path

from .views import WishlistItemDetailView, WishlistItemListCreateView

urlpatterns = [
    path('', WishlistItemListCreateView.as_view(), name='wishlist-item-list'),
    path('<int:pk>/', WishlistItemDetailView.as_view(), name='wishlist-item-detail'),
]
