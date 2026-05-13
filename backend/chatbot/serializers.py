from rest_framework import serializers

from products.serializers import ProductSerializer


class ChatbotRequestSerializer(serializers.Serializer):
    message = serializers.CharField(max_length=2500)
    product_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)


class ChatbotResponseSerializer(serializers.Serializer):
    query = serializers.CharField()
    recommendations = ProductSerializer(many=True)
    message = serializers.CharField()
