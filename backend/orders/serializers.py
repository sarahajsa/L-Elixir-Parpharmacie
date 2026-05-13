from datetime import timedelta

from django.db import transaction
from django.db.models import F
from django.utils import timezone
from rest_framework import serializers

from products.models import Product
from .models import Order, OrderItem, ShippingAddress


class ShippingAddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingAddress
        fields = ['address', 'city', 'postal_code', 'country']


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'name', 'quantity', 'price', 'image']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)
    shipping_address = ShippingAddressSerializer()
    user = serializers.StringRelatedField(read_only=True)
    customer_email = serializers.EmailField(source='user.email', read_only=True)
    customer_name = serializers.SerializerMethodField()
    can_cancel = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id', 'user', 'customer_email', 'customer_name', 'payment_method', 'tax_price', 'shipping_price',
            'total_price', 'status', 'paid_at', 'delivered_at', 'estimated_delivery_at', 'driver_phone',
            'return_requested', 'return_reason', 'return_status', 'can_cancel', 'created_at',
            'items', 'shipping_address',
        ]
        read_only_fields = [
            'status', 'paid_at', 'delivered_at', 'estimated_delivery_at', 'driver_phone',
            'return_requested', 'return_reason', 'return_status', 'can_cancel', 'created_at',
        ]

    def get_customer_name(self, obj):
        u = obj.user
        full = f'{u.first_name} {u.last_name}'.strip()
        return full or u.email

    def get_can_cancel(self, obj):
        if obj.status in ('cancelled', 'completed'):
            return False
        if obj.status in ('shipped', 'in_transit'):
            return False
        now = timezone.now()
        if obj.estimated_delivery_at:
            return now <= obj.estimated_delivery_at - timedelta(hours=24)
        return obj.status in ('pending', 'processing')

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items')
        shipping_data = validated_data.pop('shipping_address')
        order = Order.objects.create(**validated_data)
        ShippingAddress.objects.create(order=order, **shipping_data)
        for item_data in items_data:
            product = item_data['product']
            qty = item_data['quantity']
            if product.count_in_stock < qty:
                raise serializers.ValidationError(
                    {'items': f'Stock insuffisant pour « {product.name} » (disponible : {product.count_in_stock}).'}
                )
            OrderItem.objects.create(order=order, **item_data)
            Product.objects.filter(pk=product.pk).update(count_in_stock=F('count_in_stock') - qty)
        order.estimated_delivery_at = timezone.now() + timedelta(days=3)
        order.save(update_fields=['estimated_delivery_at'])
        return order


class OrderStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ['status']


class OrderReturnRequestSerializer(serializers.Serializer):
    reason = serializers.CharField(min_length=5, max_length=2000)
