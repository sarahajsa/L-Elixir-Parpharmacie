from django.db import models
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from django.core.files import File
from django.conf import settings

import os
import uuid
import urllib.request


from orders.models import Order

from .models import Category, Product, ProductImage, ProductReview

from .review_stats import refresh_product_review_aggregates
from .serializers import (
    CategorySerializer,
    ProductReviewCreateSerializer,
    ProductReviewModerateSerializer,
    ProductReviewModerationSerializer,
    ProductReviewPublicSerializer,
    ProductSerializer,
)



class CategoryListView(generics.ListAPIView):
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return Category.objects.annotate(
            product_count=Count('products', filter=Q(products__is_active=True)),
        ).order_by('name')


class ProductListView(generics.ListAPIView):
    queryset = Product.objects.filter(is_active=True)
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        queryset = Product.objects.filter(is_active=True)
        category = self.request.query_params.get('category')
        brand = self.request.query_params.get('brand')
        
        if category:
            queryset = queryset.filter(category__slug=category)
        if brand:
            queryset = queryset.filter(brand__iexact=brand)
        
        return queryset


class ProductSearchView(generics.ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        queryset = Product.objects.filter(is_active=True)
        query = self.request.GET.get('q')
        if query:
            queryset = queryset.filter(
                models.Q(name__icontains=query) | models.Q(description__icontains=query)
            )
        return queryset


class ProductDetailView(generics.RetrieveAPIView):
    queryset = Product.objects.filter(is_active=True)
    serializer_class = ProductSerializer
    lookup_field = 'id'
    lookup_url_kwarg = 'id'
    permission_classes = [permissions.AllowAny]


class ProductReviewListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.AllowAny]

    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated()]
        return super().get_permissions()

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return ProductReviewCreateSerializer
        return ProductReviewPublicSerializer

    def get_queryset(self):
        return ProductReview.objects.filter(
            product_id=self.kwargs['id'],
            is_approved=True,
        ).select_related('user')

    def perform_create(self, serializer):
        product = get_object_or_404(Product, pk=self.kwargs['id'], is_active=True)
        user = self.request.user
        if ProductReview.objects.filter(product=product, user=user).exists():
            raise ValidationError({'detail': 'Vous avez déjà publié un avis pour ce produit.'})
        if not Order.objects.filter(user=user, items__product=product).exclude(status='cancelled').exists():
            raise ValidationError({'detail': 'Seuls les clients ayant commandé ce produit peuvent laisser un avis.'})
        serializer.save(product=product, user=user, is_approved=False)


class ProductReviewModerationListView(generics.ListAPIView):
    serializer_class = ProductReviewModerationSerializer
    permission_classes = [permissions.IsAdminUser]
    pagination_class = None

    def get_queryset(self):
        return ProductReview.objects.filter(is_approved=False).select_related('product', 'user').order_by('-created_at')


class ProductReviewModerateView(generics.UpdateAPIView):
    queryset = ProductReview.objects.all()
    serializer_class = ProductReviewModerateSerializer
    permission_classes = [permissions.IsAdminUser]
    http_method_names = ['patch', 'head', 'options']

    def perform_update(self, serializer):
        review = serializer.save()
        refresh_product_review_aggregates(review.product_id)


class ProductReviewRejectView(generics.DestroyAPIView):
    """Suppression d’un avis refusé (modération)."""
    queryset = ProductReview.objects.all()
    permission_classes = [permissions.IsAdminUser]
    http_method_names = ['delete', 'head', 'options']


class ProductByBarcodeView(APIView):
    """Recherche d'un produit actif par code-barres (EAN, UPC, etc.)."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        code = (request.query_params.get('code') or '').strip()
        if not code:
            return Response({'detail': 'Paramètre code requis.'}, status=status.HTTP_400_BAD_REQUEST)
        product = Product.objects.filter(barcode=code, is_active=True).first()
        if not product:
            return Response({'detail': 'Aucun produit trouvé pour ce code.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(ProductSerializer(product).data)


class ProductImageUpdateView(APIView):

    """Mise à jour de l'image d'un produit (staff uniquement).

    Accepte : multipart/form-data avec un champ 'image' (fichier).
    Stocke l'image sur MEDIA via le modèle ProductImage (ImageField),
    puis renvoie dans Product.image le chemin relatif MEDIA (sans MEDIA_URL).
    """

    permission_classes = [permissions.IsAdminUser]

    def patch(self, request, id: int):
        product = get_object_or_404(Product, pk=id)

        uploaded = request.FILES.get('image')
        if not uploaded:
            return Response({'detail': "Champ 'image' requis."}, status=status.HTTP_400_BAD_REQUEST)

        # On garde "une seule image" : on supprime l'ancienne (s'il y en a) puis on crée la nouvelle.
        ProductImage.objects.filter(product=product).delete()

        pi = ProductImage.objects.create(product=product, image=uploaded)

        # Stocker un chemin exploitable côté front : Product.image attend un chemin relatif.
        # Exemple: products/abc.jpg (MEDIA_URL sera préfixé dans le front).
        product.image = pi.image.name
        product.save(update_fields=['image', 'updated_at'])

        return Response(ProductSerializer(product).data, status=status.HTTP_200_OK)


class ProductImageFromUrlUpdateView(APIView):
    """Mise à jour de l'image d'un produit via URL (staff uniquement).

    Accepte : JSON {"image": "https://..."}
    Télécharge l'image côté backend, la stocke sur MEDIA via ProductImage(ImageField),
    puis renvoie ProductSerializer.
    """

    permission_classes = [permissions.IsAdminUser]

    def patch(self, request, id: int):
        product = get_object_or_404(Product, pk=id)

        image_url = (request.data.get('image') or '').strip()
        if not image_url:
            return Response({'detail': "Champ 'image' (URL) requis."}, status=status.HTTP_400_BAD_REQUEST)

        # Télécharger l’image (simple, suffisant pour dev). En prod, ajouter timeouts & validation.
        try:
            with urllib.request.urlopen(image_url, timeout=20) as resp:
                content = resp.read()
        except Exception as e:
            return Response({'detail': f"Téléchargement impossible: {e}"}, status=status.HTTP_400_BAD_REQUEST)

        # Déterminer extension depuis Content-Type ou fallback.
        content_type = ''
        try:
            with urllib.request.urlopen(image_url, timeout=20) as resp2:
                content_type = resp2.headers.get('Content-Type') or ''
        except Exception:
            content_type = ''

        ext = 'jpg'
        ct = content_type.lower()
        if 'png' in ct:
            ext = 'png'
        elif 'jpeg' in ct or 'jpg' in ct:
            ext = 'jpg'
        elif 'webp' in ct:
            ext = 'webp'

        filename = f"product_{product.pk}_{uuid.uuid4().hex}.{ext}"

        # Supprimer l’ancienne image puis créer la nouvelle.
        ProductImage.objects.filter(product=product).delete()

        # ImageField attend un fichier-like. On crée un fichier temporaire simple.
        tmp_dir = os.path.join(settings.BASE_DIR, 'tmp')
        os.makedirs(tmp_dir, exist_ok=True)
        tmp_path = os.path.join(tmp_dir, filename)
        with open(tmp_path, 'wb') as f:
            f.write(content)

        try:
            with open(tmp_path, 'rb') as f:
                # save=True pour que ImageField stocke le fichier.
                pi = ProductImage.objects.create(product=product, image=File(f, name=filename))
        finally:
            try:
                os.remove(tmp_path)
            except Exception:
                pass

        product.image = pi.image.name
        product.save(update_fields=['image', 'updated_at'])

        return Response(ProductSerializer(product).data, status=status.HTTP_200_OK)


class ProductStockUpdateView(APIView):

    """Mise à jour du stock d’un produit (staff uniquement)."""
    permission_classes = [permissions.IsAdminUser]

    def patch(self, request, id: int):
        product = get_object_or_404(Product, pk=id)
        raw = request.data.get('count_in_stock', None)
        if raw is None:
            return Response({'detail': 'count_in_stock requis.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            v = int(raw)
        except (TypeError, ValueError):
            return Response({'detail': 'count_in_stock invalide.'}, status=status.HTTP_400_BAD_REQUEST)
        if v < 0:
            v = 0
        product.count_in_stock = v
        product.save(update_fields=['count_in_stock', 'updated_at'])
        return Response(ProductSerializer(product).data, status=status.HTTP_200_OK)


class ProductListCreateView(generics.ListCreateAPIView):
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return Product.objects.filter(is_active=True)

    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAdminUser()]
        return super().get_permissions()

    def perform_create(self, serializer):
        # Gérer la création avec génération automatique du slug
        validated_data = serializer.validated_data
        
        # Générer un slug si non fourni
        if not validated_data.get('slug'):
            import re
            name = validated_data.get('name', '')
            slug = re.sub(r'[^a-zA-Z0-9\s-]', '', name).lower().strip()
            slug = re.sub(r'[-\s]+', '-', slug)
            validated_data['slug'] = slug
        
        # Gérer la catégorie
        category_name = validated_data.pop('category', None)
        if category_name:
            try:
                from .models import Category
                category = Category.objects.get(name=category_name)
                validated_data['category'] = category
            except Category.DoesNotExist:
                # Créer la catégorie si elle n'existe pas
                from .models import Category
                category = Category.objects.create(name=category_name, slug=category_name.lower().replace(' ', '-'))
                validated_data['category'] = category
        
        serializer.save(**validated_data)



class ProductDeleteView(APIView):
    """Suppression d'un produit (staff uniquement)."""
    permission_classes = [permissions.IsAdminUser]
    
    def delete(self, request, id: int):
        """Implémentation DELETE simple et fonctionnelle."""
        try:
            product = Product.objects.get(pk=id)
            product.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Product.DoesNotExist:
            return Response({'detail': 'Produit non trouvé.'}, status=status.HTTP_404_NOT_FOUND)


class ProductUpdateView(APIView):
    """Mise à jour complète d'un produit (staff uniquement)."""
    permission_classes = [permissions.IsAdminUser]
    
    def patch(self, request, id: int):
        """Implémentation PATCH simple et fonctionnelle."""
        try:
            product = Product.objects.get(pk=id)
        except Product.DoesNotExist:
            return Response({'detail': 'Produit non trouvé.'}, status=status.HTTP_404_NOT_FOUND)
        
        # Mise à jour manuelle des champs
        data = request.data
        
        if 'price' in data:
            try:
                product.price = float(data['price'])
            except (ValueError, TypeError):
                return Response({'price': 'Prix invalide.'}, status=status.HTTP_400_BAD_REQUEST)
        
        if 'name' in data:
            product.name = data['name']
        
        if 'brand' in data:
            product.brand = data['brand']
        
        if 'description' in data:
            product.description = data['description']
        
        if 'count_in_stock' in data:
            try:
                product.count_in_stock = int(data['count_in_stock'])
                if product.count_in_stock < 0:
                    product.count_in_stock = 0
            except (ValueError, TypeError):
                return Response({'count_in_stock': 'Stock invalide.'}, status=status.HTTP_400_BAD_REQUEST)
        
        if 'barcode' in data:
            product.barcode = data['barcode']
        
        if 'old_price' in data and data['old_price']:
            try:
                product.old_price = float(data['old_price'])
            except (ValueError, TypeError):
                return Response({'old_price': 'Ancien prix invalide.'}, status=status.HTTP_400_BAD_REQUEST)
        
        product.save()
        
        # Retourner les données sérialisées
        serializer = ProductSerializer(product)
        return Response(serializer.data, status=status.HTTP_200_OK)
