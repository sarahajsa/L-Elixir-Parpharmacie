from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import ChatbotRequestSerializer, ChatbotResponseSerializer
from .services import chatbot_handle


class ChatbotRecommendationView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ChatbotRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message = serializer.validated_data['message']
        product_id = serializer.validated_data.get('product_id')
        recommendations, bot_message = chatbot_handle(message, product_id)

        response_data = {
            'query': message,
            'recommendations': recommendations,
            'message': bot_message,
        }
        response_serializer = ChatbotResponseSerializer(response_data)
        return Response(response_serializer.data, status=status.HTTP_200_OK)
