from django.urls import path

from .views import (
    OrderCancelView,
    OrderCreateView,
    OrderDetailView,
    OrderListView,
    OrderPendingReturnsListView,
    OrderReturnReceiveView,
    OrderReturnRequestView,
    OrderStatusUpdateView,
)

urlpatterns = [
    path('', OrderListView.as_view(), name='order-list'),
    path('create/', OrderCreateView.as_view(), name='order-create'),
    path('returns/pending/', OrderPendingReturnsListView.as_view(), name='order-returns-pending'),
    path('<int:pk>/', OrderDetailView.as_view(), name='order-detail'),
    path('<int:pk>/status/', OrderStatusUpdateView.as_view(), name='order-status'),
    path('<int:pk>/cancel/', OrderCancelView.as_view(), name='order-cancel'),
    path('<int:pk>/return/', OrderReturnRequestView.as_view(), name='order-return'),
    path('<int:pk>/return/receive/', OrderReturnReceiveView.as_view(), name='order-return-receive'),
]
