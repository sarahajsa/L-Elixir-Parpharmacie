from django.contrib import admin

from .models import Category, Product, ProductImage, ProductReview


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'slug')
    search_fields = ('name',)
    prepopulated_fields = {'slug': ('name',)}


@admin.register(ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):
    list_display = ('id', 'product', 'user', 'rating', 'is_approved', 'created_at')
    list_filter = ('is_approved', 'rating')
    search_fields = ('product__name', 'user__email', 'comment')


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'brand', 'barcode', 'category', 'price', 'count_in_stock', 'is_active')
    list_filter = ('category', 'is_active', 'brand')
    search_fields = ('name', 'description', 'barcode', 'brand')
    prepopulated_fields = {'slug': ('name',)}
    inlines = [ProductImageInline]
