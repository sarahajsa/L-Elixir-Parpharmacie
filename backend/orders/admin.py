from django.contrib import admin

from .models import Order, OrderItem, ShippingAddress


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


class ShippingAddressInline(admin.StackedInline):
    model = ShippingAddress
    extra = 0
    max_num = 1


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        'id', 'user', 'status', 'total_price', 'payment_method', 'driver_phone',
        'return_requested', 'return_status', 'paid_at', 'estimated_delivery_at', 'delivered_at', 'created_at',
    )
    list_filter = ('status', 'paid_at', 'delivered_at', 'return_requested', 'return_status')
    search_fields = ('user__email', 'id')
    inlines = [OrderItemInline, ShippingAddressInline]


@admin.register(ShippingAddress)
class ShippingAddressAdmin(admin.ModelAdmin):
    list_display = ('order', 'address', 'city', 'country')
