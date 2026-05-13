from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import timedelta

from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from products.models import Product

from .models import Order
from .serializers import OrderSerializer, OrderStatusSerializer, OrderReturnRequestSerializer


class OrderCreateView(generics.CreateAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class OrderDetailView(generics.RetrieveAPIView):
    queryset = Order.objects.all()
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        order = super().get_object()
        if order.user != self.request.user and not self.request.user.is_staff:
            raise PermissionDenied('Accès refusé à cette commande.')
        return order


class OrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        if self.request.user.is_staff:
            return Order.objects.all().select_related('user').prefetch_related('items').order_by('-created_at')
        return Order.objects.filter(user=self.request.user).select_related('user').prefetch_related('items').order_by('-created_at')


class OrderStatusUpdateView(generics.UpdateAPIView):
    """Réservé au personnel (is_staff) — mise à jour du statut depuis l’interface magasin."""
    queryset = Order.objects.all()
    serializer_class = OrderStatusSerializer
    permission_classes = [permissions.IsAdminUser]
    http_method_names = ['patch', 'head', 'options']


class OrderCancelView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        order = get_object_or_404(Order.objects.select_for_update(), pk=pk)
        if order.user_id != request.user.id and not request.user.is_staff:
            raise PermissionDenied('Accès refusé à cette commande.')
        if order.status in ('cancelled', 'completed'):
            raise ValidationError({'detail': 'Cette commande ne peut pas être annulée.'})
        if order.status in ('shipped', 'in_transit'):
            raise ValidationError({'detail': 'Expédition en cours : contactez le support pour toute modification.'})
        now = timezone.now()
        if order.estimated_delivery_at and now > order.estimated_delivery_at - timedelta(hours=24):
            raise ValidationError({'detail': 'Annulation impossible : moins de 24 h avant la livraison prévue.'})
        if not order.estimated_delivery_at and order.status not in ('pending', 'processing'):
            raise ValidationError({'detail': 'Commande non annulable.'})

        for item in order.items.all():
            Product.objects.filter(pk=item.product_id).update(count_in_stock=F('count_in_stock') + item.quantity)
        order.status = 'cancelled'
        order.save(update_fields=['status'])
        return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)


class OrderReturnRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        order = get_object_or_404(Order, pk=pk)
        if order.user_id != request.user.id:
            raise PermissionDenied('Accès refusé à cette commande.')
        if order.status == 'cancelled':
            raise ValidationError({'detail': 'Commande annulée.'})
        if order.status != 'completed':
            raise ValidationError({'detail': 'Le retour n’est possible qu’après livraison de la commande.'})
        if order.return_status == 'received':
            raise ValidationError({'detail': 'Ce retour a déjà été traité.'})
        if order.return_requested:
            raise ValidationError({'detail': 'Une demande de retour est déjà enregistrée.'})
        ser = OrderReturnRequestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        order.return_requested = True
        order.return_reason = ser.validated_data['reason']
        order.return_status = 'requested'
        order.save(update_fields=['return_requested', 'return_reason', 'return_status'])
        return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)


class OrderPendingReturnsListView(generics.ListAPIView):
    """Commandes avec retour client en attente de réception magasin (stock)."""
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAdminUser]
    pagination_class = None

    def get_queryset(self):
        return (
            Order.objects.filter(return_requested=True, return_status='requested')
            .select_related('user')
            .prefetch_related('items')
            .order_by('-created_at')
        )


class OrderReturnReceiveView(APIView):
    """Marque le retour comme réceptionné et réintègre les quantités en stock."""
    permission_classes = [permissions.IsAdminUser]

    @transaction.atomic
    def post(self, request, pk):
        order = get_object_or_404(Order.objects.select_for_update(), pk=pk)
        if order.return_status != 'requested':
            raise ValidationError({'detail': 'Aucun retour en attente de réception pour cette commande.'})
        for item in order.items.all():
            Product.objects.filter(pk=item.product_id).update(count_in_stock=F('count_in_stock') + item.quantity)
        order.return_status = 'received'
        order.save(update_fields=['return_status'])
        return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)
