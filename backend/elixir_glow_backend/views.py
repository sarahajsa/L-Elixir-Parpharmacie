from django.http import JsonResponse


def api_root(_request):
    """Évite une 404 sur GET / — l’API est sous /api/…."""
    return JsonResponse(
        {
            "service": "L'Elixir API",
            "version": "1",
            "endpoints": {
                "admin": "/admin/",
                "accounts": "/api/accounts/",
                "products": "/api/products/",
                "orders": "/api/orders/",
                "cart": "/api/cart/",
                "wishlist": "/api/wishlist/",
                "chatbot": "/api/chatbot/",
            },
            "hint": "Le site vitrine utilise le frontend (Vite) ; cette URL sert surtout à vérifier que Django répond.",
        }
    )
