from django.urls import path

from .views import CartItemDetailView, CartItemListCreateView

urlpatterns = [
    path('', CartItemListCreateView.as_view(), name='cart-item-list'),
    path('<int:pk>/', CartItemDetailView.as_view(), name='cart-item-detail'),
]
