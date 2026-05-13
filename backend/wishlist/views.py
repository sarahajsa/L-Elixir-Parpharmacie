from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied

from .models import WishlistItem
from .serializers import WishlistItemSerializer


class WishlistItemListCreateView(generics.ListCreateAPIView):
    serializer_class = WishlistItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return WishlistItem.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class WishlistItemDetailView(generics.RetrieveDestroyAPIView):
    queryset = WishlistItem.objects.all()
    serializer_class = WishlistItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        wishlist_item = super().get_object()
        if wishlist_item.user != self.request.user:
            raise PermissionDenied('Access denied to this wishlist item.')
        return wishlist_item
