from django.urls import path

from .views import ChatbotRecommendationView

urlpatterns = [
    path('', ChatbotRecommendationView.as_view(), name='chatbot-recommendation'),
]
