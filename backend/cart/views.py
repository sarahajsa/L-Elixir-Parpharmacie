from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied

from .models import CartItem
from .serializers import CartItemSerializer


class CartItemListCreateView(generics.ListCreateAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return CartItem.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class CartItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = CartItem.objects.all()
    serializer_class = CartItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        cart_item = super().get_object()
        if cart_item.user != self.request.user:
            raise PermissionDenied('Access denied to this cart item.')
        return cart_item
