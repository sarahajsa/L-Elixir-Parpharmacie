from rest_framework import serializers

from .models import Category, Product, ProductImage, ProductReview, PackProduct


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ['id', 'image', 'alt_text']


class PackProductSerializer(serializers.ModelSerializer):
    """Serializer pour les produits inclus dans un pack."""
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_price = serializers.DecimalField(source='product.price', max_digits=10, decimal_places=2, read_only=True)
    product_image = serializers.CharField(source='product.image', read_only=True)
    
    class Meta:
        model = PackProduct
        fields = ['id', 'product', 'quantity', 'product_name', 'product_price', 'product_image']


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description', 'product_count']


class ProductSerializer(serializers.ModelSerializer):
    category = serializers.CharField(write_only=True, required=False)
    category_slug = serializers.SlugField(source='category.slug', read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    pack_items = PackProductSerializer(many=True, read_only=True)  # Pour les packs

    # Product.price est DecimalField côté modèle; laisser aussi en optional pour PATCH.
    price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False)
    old_price = serializers.DecimalField(max_digits=10, decimal_places=2, allow_null=True, required=False)
    oldPrice = serializers.DecimalField(source='old_price', max_digits=10, decimal_places=2, allow_null=True, read_only=True)

    rating = serializers.FloatField(required=False, default=0)
    inStock = serializers.SerializerMethodField()
    slug = serializers.SlugField(required=False)  # Rendre slug optionnel pour PATCH
    is_pack = serializers.SerializerMethodField()  # Pour identifier si c'est un pack

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'barcode', 'description', 'price', 'old_price', 'oldPrice',
            'brand', 'badge', 'rating', 'reviews', 'image', 'ingredients',
            'count_in_stock', 'inStock', 'is_active', 'category', 'category_slug', 'images',
            'created_at', 'updated_at', 'pack_items', 'is_pack'
        ]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['category'] = instance.category.name
        
        # Générer l'URL complète pour l'image
        if data.get('image') and not data['image'].startswith('http'):
            from django.conf import settings
            from django.contrib.sites.shortcuts import get_current_site
            # Générer l'URL complète avec le domaine
            image_url = f"{settings.MEDIA_URL}{data['image']}"
            # En développement, utiliser localhost:8000
            if settings.DEBUG:
                data['image'] = f"http://127.0.0.1:8000{image_url}"
            else:
                # En production, utiliser le domaine du site
                data['image'] = f"http://{get_current_site(None).domain}{image_url}"
        
        return data

    def create(self, validated_data):
        # Utiliser la logique de perform_create existante qui fonctionne
        return super().create(validated_data)

    def update(self, instance, validated_data):
        category_name = validated_data.pop('category', None)
        if category_name:
            try:
                category = Category.objects.get(name=category_name)
                instance.category = category
            except Category.DoesNotExist:
                raise serializers.ValidationError({'category': 'Catégorie invalide.'})
        
        # Gérer automatiquement la marque si elle est fournie
        brand_name = validated_data.pop('brand', None)
        if brand_name:
            # Créer automatiquement la marque si elle n'existe pas
            from .models import Brand
            brand, created = Brand.objects.get_or_create(
                name=brand_name,
                defaults={'slug': brand_name.lower().replace(' ', '-')}
            )
            validated_data['brand'] = brand_name
        
        return super().update(instance, validated_data)

    def get_inStock(self, obj):
        return obj.count_in_stock > 0
    
    def get_is_pack(self, obj):
        """Identifier si un produit est un pack."""
        return obj.category.name == 'Pack'
    
    def get_image(self, obj):
        """Générer l'URL complète de l'image."""
        if obj.image:
            # Si l'image commence déjà par http, la retourner telle quelle
            if obj.image.startswith('http'):
                return obj.image
            # Sinon, préfixer avec MEDIA_URL
            from django.conf import settings
            return f"{settings.MEDIA_URL}{obj.image}"
        return None


class ProductReviewPublicSerializer(serializers.ModelSerializer):
    author_label = serializers.SerializerMethodField()

    class Meta:
        model = ProductReview
        fields = ['id', 'rating', 'comment', 'created_at', 'author_label']

    def get_author_label(self, obj):
        u = obj.user
        initial = (u.last_name or '')[:1]
        if u.first_name:
            return f'{u.first_name} {initial}.'.strip() if initial else u.first_name
        return 'Client certifié'


class ProductReviewCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductReview
        fields = ['rating', 'comment']

    def validate_rating(self, value):
        if not 1 <= value <= 5:
            raise serializers.ValidationError('La note doit être entre 1 et 5.')
        return value


class ProductReviewModerationSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = ProductReview
        fields = ['id', 'product', 'product_name', 'user_email', 'rating', 'comment', 'is_approved', 'created_at']


class ProductReviewModerateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductReview
        fields = ['is_approved']
