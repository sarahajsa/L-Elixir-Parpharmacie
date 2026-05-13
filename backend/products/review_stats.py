"""Recalcule note moyenne et nombre d'avis agrégés sur Product depuis les avis approuvés."""

from django.db.models import Avg, Count

from .models import Product, ProductReview


def refresh_product_review_aggregates(product_id: int) -> None:
    agg = ProductReview.objects.filter(product_id=product_id, is_approved=True).aggregate(
        avg=Avg('rating'), cnt=Count('id')
    )
    avg = agg['avg']
    cnt = agg['cnt'] or 0
    rating = round(float(avg), 2) if avg is not None else 0.0
    Product.objects.filter(pk=product_id).update(rating=rating, reviews=cnt)
