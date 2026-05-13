from django.conf import settings
from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True)
    description = models.TextField(blank=True)

    class Meta:
        verbose_name_plural = 'categories'

    def __str__(self):
        return self.name


class Brand(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Marque'
        verbose_name_plural = 'Marques'

    def __str__(self):
        return self.name


class Product(models.Model):
    category = models.ForeignKey(Category, related_name='products', on_delete=models.CASCADE)
    brand = models.CharField(max_length=120, default="L'Elixir")
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True)
    barcode = models.CharField(max_length=64, blank=True, null=True, unique=True, db_index=True)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    old_price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    badge = models.CharField(max_length=50, blank=True, null=True)
    rating = models.FloatField(default=0)
    reviews = models.PositiveIntegerField(default=0)
    image = models.CharField(max_length=255, blank=True)
    ingredients = models.TextField(blank=True)
    count_in_stock = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.name


class ProductImage(models.Model):
    product = models.ForeignKey(Product, related_name='images', on_delete=models.CASCADE)
    image = models.ImageField(upload_to='products/')
    alt_text = models.CharField(max_length=200, blank=True)

    def __str__(self):
        return f"Image for {self.product.name}"


class PackProduct(models.Model):
    """Modèle pour gérer les produits inclus dans un pack."""
    pack = models.ForeignKey(Product, related_name='pack_items', on_delete=models.CASCADE, limit_choices_to={'category__name': 'Pack'})
    product = models.ForeignKey(Product, related_name='in_packs', on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)
    
    class Meta:
        unique_together = ['pack', 'product']
        verbose_name = 'Produit du pack'
        verbose_name_plural = 'Produits des packs'

    def __str__(self):
        return f"{self.pack.name} - {self.product.name} (x{self.quantity})"


class ProductReview(models.Model):
    product = models.ForeignKey(Product, related_name='product_reviews', on_delete=models.CASCADE)
    user = models.ForeignKey('accounts.User', related_name='user_reviews', on_delete=models.CASCADE)
    rating = models.PositiveIntegerField()  # 1-5
    comment = models.TextField(blank=True)
    is_approved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ['product', 'user']
        ordering = ['-created_at']

    def __str__(self):
        return f"Review by {self.user.email} for {self.product.name}"
